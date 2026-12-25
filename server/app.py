"""EverOS Voiceprint local service.

Match a speaker and transcribe each turn locally, then use the speaker ID
to save or retrieve memories in EverOS.
"""
import io
import json
import os
import secrets
import tempfile
import threading
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime
from pathlib import Path
from typing import Annotated

import numpy as np
import soundfile as sf
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from . import handoff, isolator
from .asr import DEFAULT_MODEL as DEFAULT_ASR_MODEL
from .everos import EverOS
from .replies import Replies, is_follow_up
from .voiceprint import speech_region

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
REFS_DIR = DATA / "refs"
REG_FILE = DATA / "registry.json"
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MIN_MARGIN = 0.08


def env(name, default=""):
    v = os.environ.get(name, "")
    return v if v != "" else default


CFG = {
    "knowledge": env("EVEROS_KNOWLEDGE", "off").lower() in ("on", "1", "true", "yes"),
    "kb_id": env("EVEROS_KB_ID").strip(),
    "agent_id": env("EVEROS_AGENT_ID").strip(),
    "threshold": float(env("MATCH_THRESHOLD", "0.45")),
    "min_seconds": float(env("MIN_SECONDS", "1.0")),
    # Create a guest only if every existing profile scores below this threshold.
    "new_below": float(env("NEW_SPEAKER_BELOW", "0.30")),
    # Short clips produce unreliable voiceprints.
    "new_min_seconds": float(env("NEW_SPEAKER_MIN_SECONDS", "2.0")),
    "session_mode": env("SESSION_MODE", "per_user"),
    "room_id": env("ROOM_ID", "room_" + datetime.now().strftime("%Y%m%d")),
    "sv_model": env("SV_MODEL_ID", "iic/speech_campplus_sv_zh-cn_16k-common"),
    "asr_on": env("ASR", "on").lower() in ("on", "1", "true", "yes"),
    "keep_last_audio": env("KEEP_LAST_AUDIO", "off").lower() in ("on", "1", "true", "yes"),
    "asr_model": env("ASR_MODEL", DEFAULT_ASR_MODEL),
    "isolation": isolator.normalize_mode(env("VOICE_ISOLATION", "off")),
    "isolation_precision": isolator.normalize_precision(env("VOXLOCK_PRECISION", isolator.DEFAULT_PRECISION)),
    "isolation_threads": max(1, int(env("VOXLOCK_THREADS", "1"))),
}
everos = EverOS(env("EVEROS_BASE_URL", "https://api.evermind.ai"), env("EVEROS_API_KEY"),
                env("EVEROS_API_PREFIX", "/api/v2"), env("EVEROS_APP_ID", "voiceprint_poc"),
                env("EVEROS_PROJECT_ID", "default"), env("EVEROS_SEARCH_METHOD", "auto"))
replies = Replies(env("REPLY_BASE_URL"), env("REPLY_MODEL"), env("REPLY_API_KEY"))

MODELS = {"vp": None, "asr": None, "iso": None, "vp_error": None, "asr_error": None, "iso_error": None, "loading": True}
VP_LOCK = threading.Lock()
ASR_POOL = ThreadPoolExecutor(max_workers=1, thread_name_prefix="asr")
IO_POOL = ThreadPoolExecutor(max_workers=8, thread_name_prefix="everos")
STATE_LOCK = threading.Lock()  # Serialize registry access. Release before network calls.
STATE = {"speakers": {}, "log": [], "sessions": []}
IN_FLIGHT = Counter()
BINDING = set()
REGISTRY_EPOCH = 0
# One short-lived reference to a successful Ask. Never persist the handle or a reply.
LAST_ASK = {}


# ---------- Registry ----------
def load_registry():
    LAST_ASK.clear()
    saved = {"speakers": {}, "log": [], "sessions": []}
    if REG_FILE.exists():
        saved.update(json.loads(REG_FILE.read_text(encoding="utf-8")))
    STATE.clear()
    STATE.update(saved)


def save_registry():
    """Save under STATE_LOCK and restore the last saved state if the write fails."""
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=REG_FILE.parent,
                                         delete=False) as stream:
            tmp = Path(stream.name)
            json.dump(STATE, stream, ensure_ascii=False, allow_nan=False)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(tmp, REG_FILE)
    except Exception:
        load_registry()
        if tmp:
            tmp.unlink(missing_ok=True)
        raise


def new_vp_id():
    return "vp_" + secrets.token_hex(2)


def normalize(v):
    v = np.asarray(v, dtype=np.float32)
    return v / (np.linalg.norm(v) + 1e-9)


def strip_of(emb):
    """Scale the first 36 embedding magnitudes to [0, 1] for the voiceprint bars."""
    a = np.abs(np.asarray(emb[:36], dtype=np.float32))
    return [round(float(x), 3) for x in (a / (a.max() + 1e-9))]


def public_speaker(s, logs):
    return {"id": s["id"], "name": s["name"], "vp_id": s["vp_id"], "guest": s["guest"], "samples": s["n"],
            "strip": strip_of(s["emb"]), "utterances": logs,
            "pending_id": s.get("pending_id")}


def public_state(recent_only=False):
    # The room cards show four statements per speaker. Keep full history for API clients.
    logs = defaultdict(list)
    pending = set(STATE["speakers"])
    for entry in reversed(STATE["log"]):
        uid = entry["speaker_id"]
        if entry["mode"] != "remember" or uid not in pending:
            continue
        logs[uid].append({k: entry[k] for k in ("text", "ts", "written")})
        if recent_only and len(logs[uid]) == 4:
            pending.remove(uid)
            if not pending:
                break
    for turns in logs.values():
        turns.reverse()
    return {
        "speakers": [public_speaker(s, logs[s["id"]]) for s in STATE["speakers"].values()],
        "config": {"threshold": CFG["threshold"], "min_seconds": CFG["min_seconds"], "new_below": CFG["new_below"],
                   "session_mode": CFG["session_mode"], "room_id": CFG["room_id"]},
        "status": {
            "loading": MODELS["loading"],
            "voiceprint": {"ready": MODELS["vp"] is not None, "model": CFG["sv_model"], "error": MODELS["vp_error"]},
            "asr": {"on": CFG["asr_on"], "ready": MODELS["asr"] is not None, "model": CFG["asr_model"],
                    "error": MODELS["asr_error"]},
            "isolation": {"mode": CFG["isolation"], "ready": MODELS["iso"] is not None,
                          "precision": CFG["isolation_precision"], "error": MODELS["iso_error"]},
            "everos": {"enabled": everos.enabled, "base": everos.base, **everos.scope,
                       "backend": everos.backend, "search_method": everos.search_method},
            "reply": {"model_enabled": replies.model_enabled},
        },
    }


def session_id(sender_id):
    return CFG["room_id"] if CFG["session_mode"] == "shared" else f'{CFG["room_id"]}__{sender_id}'


def session_for(sender_id):
    sid = session_id(sender_id)
    if sid not in STATE["sessions"]:
        STATE["sessions"].append(sid)
    return sid


# ---------- Audio ----------
def read_wav(audio: UploadFile) -> np.ndarray:
    data = audio.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "This file exceeds 20 MiB. Trim the recording and try again.")
    try:
        with sf.SoundFile(io.BytesIO(data)) as source:
            sr = source.samplerate
            if not 8000 <= sr <= 192000 or source.channels > 8:
                raise HTTPException(400, "Use a sample rate of 8 to 192 kHz and up to 8 channels.")
            if source.frames > 120 * sr or source.frames * source.channels > MAX_UPLOAD_BYTES:
                raise HTTPException(413, "Too many audio samples. Try a shorter clip, up to two minutes.")
            wav = source.read(dtype="float32", always_2d=True)
    except (ValueError, RuntimeError, OSError):
        raise HTTPException(400, "Could not read this audio. Upload a WAV file or use the microphone.")
    if not wav.size or not np.isfinite(wav).all():
        raise HTTPException(400, "This recording is empty or invalid. Record a new clip.")
    # A multichannel recording may carry the microphone signal on only one channel.
    channel = np.argmax(np.mean(np.square(wav), axis=0))
    wav = wav[:, channel]
    if sr != 16000:
        from scipy.signal import resample_poly
        wav = resample_poly(wav, 16000, sr)
    return np.ascontiguousarray(wav, dtype=np.float32)


def need_vp():
    if MODELS["vp"] is None:
        raise HTTPException(503, MODELS["vp_error"] or "Loading the voiceprint model. Allow time for the first download.")
    return MODELS["vp"]


def embed_wav(vp, wav: np.ndarray) -> np.ndarray:
    with VP_LOCK:
        emb = vp.embed(wav)
    if not np.isfinite(emb).all() or np.linalg.norm(emb) < 1e-6:
        raise HTTPException(400, "Could not extract a voiceprint. Please record again.")
    return emb


# ---------- Startup ----------
def load_models():
    try:
        from .voiceprint import Voiceprint
        MODELS["vp"] = Voiceprint(str((ROOT / env("SPEAKER_REPO", "./3D-Speaker")).resolve()), CFG["sv_model"])
    except Exception as e:  # Keep the UI available to report model loading errors.
        MODELS["vp_error"] = f"Could not load the voiceprint model. {e}"
    if CFG["asr_on"]:
        try:
            from .asr import ASR
            MODELS["asr"] = ASR(CFG["asr_model"])
        except Exception as e:
            MODELS["asr_error"] = f"Could not load the transcription model. {e}"
    if CFG["isolation"] != "off":
        try:
            MODELS["iso"] = isolator.VoiceIsolator(
                precision=CFG["isolation_precision"],
                threads=CFG["isolation_threads"],
            )
        except Exception as e:
            MODELS["iso_error"] = f"Could not load VoxLock voice isolation. {e}"
    MODELS["loading"] = False


@asynccontextmanager
async def lifespan(_app: FastAPI):
    with STATE_LOCK:
        load_registry()
    threading.Thread(target=load_models, daemon=True).start()
    yield


app = FastAPI(title="EverOS Voiceprint", lifespan=lifespan)


@app.get("/")
def index():
    return FileResponse(ROOT / "web" / "index.html")


@app.get("/room.js")
def room_script():
    return FileResponse(ROOT / "web" / "room.js", media_type="text/javascript")


@app.get("/replies.js")
def replies_script():
    return FileResponse(ROOT / "web" / "replies.js", media_type="text/javascript")


@app.get("/devices")
def devices_page():
    return FileResponse(ROOT / "web" / "devices.html")


@app.get("/devices.js")
def devices_script():
    return FileResponse(ROOT / "web" / "devices.js", media_type="text/javascript")


@app.get("/device-art.js")
def device_art_script():
    return FileResponse(ROOT / "web" / "device-art.js", media_type="text/javascript")


@app.get("/optical-stage.js")
def optical_stage_script():
    return FileResponse(ROOT / "web" / "optical-stage.js", media_type="text/javascript")


@app.get("/handoff")
def handoff_page():
    return FileResponse(ROOT / "web" / "handoff.html")


@app.get("/handoff.js")
def handoff_script():
    return FileResponse(ROOT / "web" / "handoff.js", media_type="text/javascript")


@app.get("/api/handoff")
def handoff_turns():
    """Snapshot current-room statements. Never infer the session for older registry entries."""
    with STATE_LOCK:
        turns = []
        for entry in STATE["log"]:
            uid = entry["speaker_id"]
            if entry["mode"] != "remember" or entry.get("session_id") != session_id(uid):
                continue
            sp = STATE["speakers"].get(uid)
            if sp:
                turns.append({"id": uid, "name": sp["name"], "guest": sp["guest"],
                              "ts": entry["ts"], "text": entry["text"], "written": entry["written"]})
        return {"turns": turns, "room": CFG["room_id"], "backend": everos.backend,
                "knowledge": CFG["knowledge"], "agent": CFG["agent_id"]}


@app.post("/api/handoff/context")
def handoff_context(body: handoff.ContextIn):
    uid, query = body.user_id, body.query.strip()
    if not query:
        raise HTTPException(400, "Enter a topic to search.")
    with STATE_LOCK:
        sp = STATE["speakers"].get(uid)
        if not sp or sp["guest"] or uid in BINDING:
            raise HTTPException(409, "Enroll or claim this speaker before searching.")
        sid = session_id(uid)
        if not any(e["mode"] == "remember" and e["speaker_id"] == uid and e.get("session_id") == sid
                   for e in STATE["log"]):
            raise HTTPException(404, "No statement for this speaker in this room.")
        if not everos.enabled:
            raise HTTPException(409, "Connect EverOS to retrieve context.")
        epoch = REGISTRY_EPOCH
    result = handoff.lookup(everos, IO_POOL, CFG, uid, sid, query)
    with STATE_LOCK:
        check_epoch(epoch)
        if STATE["speakers"].get(uid) is not sp or uid in BINDING:
            raise HTTPException(409, "This profile changed. Reload the handoff.")
    return result


@app.get("/api/state")
def get_state(recent_only: bool = False):
    with STATE_LOCK:
        return public_state(recent_only)


class ConfigIn(BaseModel):
    threshold: float


@app.post("/api/config")
def set_config(body: ConfigIn, recent_only: bool = False):
    with STATE_LOCK:
        CFG["threshold"] = min(0.95, max(0.05, body.threshold))
        return public_state(recent_only)


# ---------- Enrollment ----------
@app.post("/api/enroll")
def enroll(audio: UploadFile = File(...), user_id: str = Form(...), name: str = Form(""),
           recent_only: bool = False):
    user_id = user_id.strip()
    if not user_id:
        raise HTTPException(400, "Enter a user ID.")
    vp = need_vp()
    epoch = REGISTRY_EPOCH
    wav = read_wav(audio)
    if len(wav) / 16000 < 3:
        raise HTTPException(400, "Record at least 3 seconds for enrollment. Aim for 8 seconds or more.")
    raw_wav = wav
    wav, active = speech_region(wav)
    if active < 1.5:
        raise HTTPException(400, "Record at least 1.5 seconds of speech. Try moving closer to the microphone.")
    emb = embed_wav(vp, wav)
    ref_source = wav if len(wav) >= isolator.MIN_SAMPLES else raw_wav
    with STATE_LOCK:
        check_epoch(epoch)
        require_idle(user_id)
        s = STATE["speakers"].get(user_id)
        if s and s.get("pending_id"):
            raise HTTPException(409, "Finish claiming this guest profile before enrolling again.")
        if s:  # Average new samples into the existing embedding.
            s["emb"] = normalize(np.asarray(s["emb"]) * s["n"] + emb).tolist()
            s["n"] += 1
            s["guest"] = False
            if name:
                s["name"] = name
        else:
            STATE["speakers"][user_id] = {"id": user_id, "name": name or user_id, "vp_id": new_vp_id(),
                                          "guest": False, "emb": emb.tolist(), "n": 1, "created": time.time()}
        if CFG["isolation"] != "off" or MODELS["iso"] is not None:
            saved_ref = isolator.save_reference(REFS_DIR, user_id, ref_source)
            STATE["speakers"][user_id]["has_ref"] = saved_ref is not None
        save_registry()
        return public_state(recent_only)


# ---------- Speaker matching and transcription ----------
def match(emb):
    rows = []
    for s in STATE["speakers"].values():
        rows.append({"id": s["id"], "name": s["name"], "vp_id": s["vp_id"], "guest": s["guest"],
                     "score": round(float(np.dot(emb, np.asarray(s["emb"], dtype=np.float32))), 4)})
    rows.sort(key=lambda r: -r["score"])
    return rows


def confident(rows, threshold):
    if not rows or rows[0]["score"] < threshold:
        return False
    return len(rows) == 1 or round(rows[0]["score"] - rows[1]["score"], 4) >= MIN_MARGIN


def user_result(res, user_id):
    """Filter out records attributed to other users, including in the request panel."""
    response = res.get("response")
    data = response.get("data") if isinstance(response, dict) else None
    if not isinstance(data, dict):
        return res
    def belongs_to_user(item):
        if not isinstance(item, dict) or item.get("stale"):
            return False
        if any(item.get(k, v) != v for k, v in everos.scope.items()):
            return False
        senders = item.get("sender_ids")
        if senders not in (None, [], [user_id]) or item.get("sender_id") not in (None, user_id):
            return False
        if item.get("user_id") is not None:
            return item["user_id"] == user_id
        return senders == [user_id]

    filtered = dict(data)
    for key in ("episodes", "profiles"):
        if key in data:
            rows = data[key]
            if rows is not None and not isinstance(rows, list):
                res = {**res, "ok": False, "error": "EverOS returned an invalid memory result."}
                rows = []
            filtered[key] = [item for item in rows or [] if belongs_to_user(item)]
    # Ask and Refresh have no session or agent scope. Use the handoff for those reads.
    for key in ("unprocessed_messages", "agent_cases", "agent_skills"):
        filtered.pop(key, None)
    return {**res, "response": {**response, "data": filtered}}


def simplify_hits(res):
    data = (res.get("response") or {}).get("data") if isinstance(res.get("response"), dict) else None
    if not isinstance(data, dict) or not res.get("ok"):
        return {"episodes": [], "profiles": []}
    eps = []
    for e in data.get("episodes") or []:
        facts = e.get("atomic_facts") if isinstance(e.get("atomic_facts"), list) else []
        eps.append({"summary": e.get("summary") or e.get("episode") or "", "subject": e.get("subject", ""),
                    "score": e.get("score"), "user_id": e.get("user_id"), "sender_ids": e.get("sender_ids"),
                    "facts": [f.get("content", "") for f in facts if isinstance(f, dict)]})
    return {"episodes": eps, "profiles": [p.get("profile_data") for p in (data.get("profiles") or [])]}


def check_epoch(epoch):
    if epoch != REGISTRY_EPOCH:
        raise HTTPException(409, "A profile was removed while processing the recording. Please try again.")


def require_idle(*ids):
    if any(uid in BINDING or IN_FLIGHT[uid] for uid in ids):
        raise HTTPException(409, "This profile is busy. Please try again shortly.")


def select_speaker(rows, emb, duration, mode, can_update):
    """Match under STATE_LOCK. Ambiguous turns skip profile updates, writes and searches."""
    if confident(rows, CFG["threshold"]):
        sp = STATE["speakers"][rows[0]["id"]]
        if sp["id"] in BINDING:
            return None, "A claim is in progress. Please try again shortly."
        if sp["guest"] and sp["n"] < 20 and can_update and mode == "remember":
            sp["emb"] = normalize(np.asarray(sp["emb"]) * sp["n"] + emb).tolist()
            sp["n"] += 1
        return sp, "hit"
    if rows and rows[0]["score"] >= CFG["threshold"]:
        return None, "Two voices sound too similar. Please speak one at a time."
    if rows and rows[0]["score"] >= CFG["new_below"]:
        return None, "The match score is too low. Try a longer sentence."
    if mode == "ask":
        return None, "Unrecognized voice. Enroll or speak in Remember mode first."
    if not can_update:
        return None, "Transcription is not ready yet. Please try again shortly."
    if duration < CFG["new_min_seconds"]:
        return None, f'Speak for at least {CFG["new_min_seconds"]:.1f} seconds to create a guest profile.'
    STATE["auto_n"] = STATE.get("auto_n", 0) + 1
    gid = "spk_" + secrets.token_hex(6)
    sp = {"id": gid, "name": f'Speaker {STATE["auto_n"]}', "vp_id": new_vp_id(), "guest": True,
          "emb": emb.tolist(), "n": 1, "created": time.time()}
    STATE["speakers"][gid] = sp
    return sp, "new_guest"


def previous_question(uid, handle, text):
    """Resolve the tab's one-use handle under STATE_LOCK, after a fresh voice match."""
    if (handle and handle == LAST_ASK.get("handle") and uid == LAST_ASK.get("uid")
            and time.monotonic() < LAST_ASK["expires"] and STATE["log"]
            and STATE["log"][-1]["ts"] == LAST_ASK["ts"] and is_follow_up(text)):
        return STATE["log"][-1]["text"]
    return ""


def enrolled_references() -> dict[str, np.ndarray]:
    """Snapshot enrolled speaker reference clips outside STATE_LOCK."""
    with STATE_LOCK:
        uids = [uid for uid, sp in STATE["speakers"].items() if not sp.get("guest") and sp.get("has_ref")]
    refs: dict[str, np.ndarray] = {}
    for uid in uids:
        clip = isolator.load_reference(REFS_DIR, uid)
        if clip is not None:
            refs[uid] = clip
    return refs


def resolve_target_ref(speaker_id: str | None) -> tuple[str | None, np.ndarray | None]:
    refs = enrolled_references()
    if speaker_id:
        uid = speaker_id.strip()
        if uid in refs:
            return uid, refs[uid]
        return None, None
    if len(refs) == 1:
        uid, clip = next(iter(refs.items()))
        return uid, clip
    return None, None


def separate_overlap(iso, vp, asr, wav: np.ndarray, mode: str, epoch: int,
                     previous_ask: str | None, recent_only: bool):
    """Separate overlapping enrolled speakers with VoxLock and persist each clean track."""
    refs = enrolled_references()
    if not refs:
        return None
    separated = iso.separate_many(wav, refs)
    verified = []
    for candidate_uid, (cleaned, iso_meta) in separated.items():
        seg, active = speech_region(cleaned)
        if len(seg) / 16000 < CFG["min_seconds"] or active < 0.4:
            continue
        emb = embed_wav(vp, seg)
        with STATE_LOCK:
            check_epoch(epoch)
            rows = match(emb)
            sp = STATE["speakers"].get(candidate_uid)
            if not sp or candidate_uid in BINDING:
                continue
            if not confident(rows, CFG["threshold"]) or rows[0]["id"] != candidate_uid:
                continue
            verified.append({
                "uid": candidate_uid,
                "name": sp["name"],
                "emb": emb,
                "rows": rows,
                "score": rows[0]["score"],
                "wav": cleaned,
                "meta": iso_meta,
            })
    if not verified:
        return None
    verified.sort(key=lambda item: -item["score"])

    # In Ask mode, answer for the strongest verified isolated speaker.
    selected = verified[:1] if mode == "ask" else verified
    for track in selected:
        if asr:
            try:
                track["text"] = ASR_POOL.submit(asr.transcribe, track["wav"]).result()
            except Exception as err:
                track["asr_error"] = str(err)
                track["text"] = ""
        else:
            track["text"] = ""

    selected = [tr for tr in selected if tr["text"] or not CFG["asr_on"]]
    if not selected:
        return None

    # Register log entries and reserve IN_FLIGHT under STATE_LOCK.
    now_ms = int(time.time() * 1000)
    reserved_uids = []
    with STATE_LOCK:
        check_epoch(epoch)
        LAST_ASK.clear()
        for idx, tr in enumerate(selected):
            uid = tr["uid"]
            if uid in BINDING or uid not in STATE["speakers"]:
                tr["skip"] = True
                continue
            tr["previous"] = previous_question(uid, previous_ask, tr["text"]) if mode == "ask" else ""
            entry = {"ts": now_ms + idx, "speaker_id": uid, "text": tr["text"],
                     "mode": mode, "written": False}
            sid = session_for(uid) if mode == "remember" else None
            entry["session_id"] = sid
            tr["entry"] = entry
            tr["sid"] = sid
            STATE["log"].append(entry)
            IN_FLIGHT[uid] += 1
            reserved_uids.append(uid)
        save_registry()

    active_tracks = [tr for tr in selected if not tr.get("skip")]
    if not active_tracks:
        return None

    try:
        track_outputs = []
        primary_out = None
        for tr in active_tracks:
            uid, name, text = tr["uid"], tr["name"], tr["text"]
            if mode == "ask":
                query = f'{tr["previous"]} {text}' if tr["previous"] else text
                res = user_result(everos.search(uid, query), uid)
                hits = simplify_hits(res)
                reply = replies.answer(text, hits["episodes"], tr["previous"]) if (res.get("sent") and res.get("ok")) else None
                item_out = {"speaker_id": uid, "name": name, "score": tr["score"], "text": text,
                            "everos": res, "hits": hits, "reply": reply, "ms": tr["meta"].get("ms", 0)}
            else:
                res = everos.add(tr["sid"], uid, name, text, tr["entry"]["ts"])
                with STATE_LOCK:
                    if res.get("ok"):
                        tr["entry"]["written"] = True
                        save_registry()
                item_out = {"speaker_id": uid, "name": name, "score": tr["score"], "text": text,
                            "everos": res, "ms": tr["meta"].get("ms", 0)}
            track_outputs.append(item_out)
            if primary_out is None:
                primary_out = (tr, item_out)

        p_tr, p_item = primary_out
        result = {
            "status": "ok",
            "mode": mode,
            "duration": round(len(wav) / 16000, 2),
            "threshold": CFG["threshold"],
            "incoming_strip": strip_of(p_tr["emb"]),
            "text": p_item["text"],
            "match": {"rows": p_tr["rows"], "decision": "hit", "speaker_id": p_item["speaker_id"]},
            "everos": p_item["everos"],
            "isolation": {
                "mode": "multi",
                "separated": True,
                "track_count": len(track_outputs),
                "tracks": track_outputs,
            },
            "state": get_state(recent_only),
        }
        if mode == "ask":
            result["hits"] = p_item["hits"]
            if p_item.get("reply") is not None:
                result["reply"] = p_item["reply"]
        return result
    finally:
        with STATE_LOCK:
            for uid in reserved_uids:
                IN_FLIGHT[uid] -= 1
                if not IN_FLIGHT[uid]:
                    del IN_FLIGHT[uid]


@app.post("/api/utterance")
def utterance(audio: UploadFile = File(...), mode: str = Form("remember"),
              previous_ask: Annotated[str | None, Form(max_length=64)] = None,
              speaker_id: Annotated[str | None, Form(max_length=64)] = None,
              recent_only: bool = False):
    if mode not in ("remember", "ask"):
        raise HTTPException(400, "Select Remember or Ask mode.")
    epoch = REGISTRY_EPOCH
    vp = need_vp()
    wav = read_wav(audio)
    raw_wav = wav
    iso = MODELS["iso"]
    iso_mode = CFG["isolation"]
    iso_info = None
    if iso is not None and iso_mode in ("auto", "target"):
        if iso_mode == "target":
            target_uid, ref = resolve_target_ref(speaker_id)
            if ref is not None:
                wav, meta = iso.isolate(wav, sample=ref)
                iso_info = {"mode": "target", "target_speaker_id": target_uid, **meta}
            else:
                wav, meta = iso.isolate(wav)
                iso_info = {"mode": "auto", **meta}
        else:
            wav, meta = iso.isolate(wav)
            iso_info = {"mode": "auto", **meta}
    elif iso is not None and iso_mode == "multi" and speaker_id:
        target_uid, ref = resolve_target_ref(speaker_id)
        if ref is not None:
            wav, meta = iso.isolate(wav, sample=ref)
            iso_info = {"mode": "target", "target_speaker_id": target_uid, **meta}

    speech, active = speech_region(wav)
    duration = len(speech) / 16000
    out = {"status": "ok", "mode": mode, "duration": round(len(raw_wav) / 16000, 2),
           "threshold": CFG["threshold"]}
    if iso_info is not None:
        out["isolation"] = iso_info
    if active == 0:
        return {**out, "status": "no_speech", "message": "No speech detected. Check your microphone.",
                "state": get_state(recent_only)}
    if duration < CFG["min_seconds"] or active < 0.4:
        return {**out, "status": "too_short", "message": "The clip was too short. Try a longer sentence.",
                "state": get_state(recent_only)}

    asr = MODELS["asr"]
    transcription = ASR_POOL.submit(asr.transcribe, wav) if asr else None
    emb = embed_wav(vp, speech)
    try:
        text = transcription.result() if transcription else ""
    except Exception as error:
        return {**out, "status": "no_text", "asr_error": str(error),
                "message": "Transcription failed. Please try again.", "state": get_state(recent_only)}
    if asr and not text:
        return {**out, "status": "no_speech", "message": "Could not hear you clearly. Please repeat that.",
                "state": get_state(recent_only)}

    try_multi = False
    with STATE_LOCK:
        check_epoch(epoch)
        if CFG["keep_last_audio"]:
            try:
                sf.write(DATA / "last_utterance.wav", wav, 16000, subtype="PCM_16")
            except (OSError, RuntimeError):
                pass
        rows = match(emb)
        out.update(threshold=CFG["threshold"], incoming_strip=strip_of(emb), text=text)
        sp, decision = select_speaker(rows, emb, duration, mode, bool(text) or not CFG["asr_on"])
        if sp is None:
            if iso is not None and iso_mode == "multi" and not speaker_id:
                try_multi = True
            else:
                LAST_ASK.clear()
                return {**out, "status": "unsure", "message": decision,
                        "match": {"rows": rows, "decision": "skipped", "speaker_id": None},
                        "state": public_state(recent_only)}
        else:
            uid, name = sp["id"], sp["name"]
            out["match"] = {"rows": rows, "decision": decision, "speaker_id": uid}
            if not text:
                if sp["guest"] and not CFG["asr_on"]:
                    save_registry()
                return {**out, "status": "no_text", "message": MODELS["asr_error"] or
                        ("Loading transcription." if CFG["asr_on"] else "Transcription is off. Matching speakers only."),
                        "state": public_state(recent_only)}

            previous = previous_question(uid, previous_ask, text) if mode == "ask" else ""
            LAST_ASK.clear()
            # Keep the local transcript if the network fails. Update only this entry on acknowledgement.
            entry = {"ts": int(time.time() * 1000), "speaker_id": uid, "text": text,
                     "mode": mode, "written": False}
            sid = session_for(uid) if mode == "remember" else None
            entry["session_id"] = sid
            STATE["log"].append(entry)
            save_registry()
            if mode == "ask":
                LAST_ASK["pending"] = entry["ts"]
            IN_FLIGHT[uid] += 1

    if try_multi:
        separated_out = separate_overlap(iso, vp, asr, raw_wav, mode, epoch, previous_ask, recent_only)
        if separated_out is not None:
            return separated_out
        with STATE_LOCK:
            LAST_ASK.clear()
            return {**out, "status": "unsure", "message": decision,
                    "match": {"rows": rows, "decision": "skipped", "speaker_id": None},
                    "state": public_state(recent_only)}

    try:
        if mode == "ask":
            query = f"{previous} {text}" if previous else text
            res = user_result(everos.search(uid, query), uid)
            out["hits"] = simplify_hits(res)
            if res.get("sent") and res.get("ok"):
                out["reply"] = replies.answer(text, out["hits"]["episodes"], previous)
        else:
            res = everos.add(sid, uid, name, text, entry["ts"])
        with STATE_LOCK:
            # An uncertain turn in another tab also invalidates a pending follow-up.
            if LAST_ASK.get("pending") == entry["ts"] and STATE["log"][-1] is entry:
                LAST_ASK.clear()
                if out.get("reply", {}).get("source") in {"memory", "model"} and len(text) <= 200:
                    out["ask_handle"] = secrets.token_urlsafe(16)
                    LAST_ASK.update(handle=out["ask_handle"], uid=uid, ts=entry["ts"], expires=time.monotonic() + 90)
            if mode == "remember" and res.get("ok"):
                entry["written"] = True
                save_registry()
            return {**out, "everos": res, "state": public_state(recent_only)}
    finally:
        with STATE_LOCK:
            IN_FLIGHT[uid] -= 1
            if not IN_FLIGHT[uid]:
                del IN_FLIGHT[uid]


@app.post("/api/identify")
def identify(audio: UploadFile = File(...)):
    """Preview a confident match without transcribing or changing profiles."""
    vp = need_vp()
    speech, active = speech_region(read_wav(audio))
    if len(speech) / 16000 < CFG["min_seconds"] or active < 0.4:
        return {"speaker_id": None, "score": None}
    emb = embed_wav(vp, speech)
    with STATE_LOCK:
        rows = match(emb)
        uid = rows[0]["id"] if confident(rows, CFG["threshold"]) else None
        return {"speaker_id": uid, "score": rows[0]["score"] if rows else None}


# ---------- Guest claims ----------
class BindIn(BaseModel):
    guest_id: str
    user_id: str
    name: str = ""


@contextmanager
def reserve_binding(guest_id, new_id):
    """Reserve both profiles for the transfer while other speakers continue talking."""
    with STATE_LOCK:
        require_idle(guest_id, new_id)
        BINDING.update((guest_id, new_id))
    try:
        yield
    finally:
        with STATE_LOCK:
            BINDING.difference_update((guest_id, new_id))


def claimed_session(entry, guest_id, new_id):
    """Preserve each tagged turn's original meeting when moving a guest's history."""
    sid = entry.get("session_id")
    if not sid:
        return session_id(new_id)
    suffix = "__" + guest_id
    return sid.removesuffix(suffix) + "__" + new_id if sid.endswith(suffix) else sid


def merge_speakers(guest_id, new_id, name):
    LAST_ASK.clear()
    guest = STATE["speakers"].pop(guest_id)
    guest.pop("pending_id", None)
    guest.pop("copied", None)
    target = STATE["speakers"].get(new_id)
    if target:
        combined = np.asarray(target["emb"]) * target["n"] + np.asarray(guest["emb"]) * guest["n"]
        target["emb"] = normalize(combined).tolist()
        target["n"] += guest["n"]
    else:
        STATE["speakers"][new_id] = {**guest, "id": new_id, "name": name, "guest": False}
    for entry in STATE["log"]:
        if entry["speaker_id"] == guest_id:
            entry["speaker_id"] = new_id
            if entry["mode"] == "remember":
                entry["written"] = everos.enabled
                if entry.get("session_id"):
                    entry["session_id"] = claimed_session(entry, guest_id, new_id)
    if CFG["session_mode"] != "shared":
        STATE["sessions"] = [sid for sid in STATE["sessions"] if not sid.endswith("__" + guest_id)]
    save_registry()


@app.post("/api/bind")
def bind(body: BindIn, recent_only: bool = False):
    guest_id, new_id = body.guest_id, body.user_id.strip()
    if not new_id or new_id == guest_id:
        raise HTTPException(400, "Enter a user ID different from the guest ID.")
    with reserve_binding(guest_id, new_id):
        with STATE_LOCK:
            guest = STATE["speakers"].get(guest_id)
            if not guest or not guest["guest"]:
                raise HTTPException(404, "Guest profile not found.")
            if guest.get("pending_id", new_id) != new_id:
                raise HTTPException(409, "Some memories have moved. Resume with the same user ID.")
            target = STATE["speakers"].get(new_id)
            if target and target.get("pending_id"):
                raise HTTPException(409, "Finish the pending claim on the target profile first.")
            name = target["name"] if target else (body.name.strip() or new_id)
            pending = [entry for entry in STATE["log"]
                       if entry["speaker_id"] == guest_id and entry["mode"] == "remember"]
            copied = guest.get("copied", 0)
            has_remote = any(entry["written"] for entry in pending)
            if not everos.enabled and (has_remote or copied):
                raise HTTPException(409, "This guest has remote memories. Reconnect to EverOS to resume the claim.")

        # Copy turns in order and save each acknowledgement so retries skip confirmed writes.
        result = None
        if everos.enabled:
            for entry in pending[copied:]:
                sid = claimed_session(entry, guest_id, new_id)
                result = everos.add(sid, new_id, name, entry["text"], entry["ts"])
                with STATE_LOCK:
                    if not result.get("ok"):
                        return {"complete": False, "moved": copied, "total": len(pending),
                                "everos": result, "cleanup": None, "state": public_state(recent_only)}
                    copied += 1
                    if sid not in STATE["sessions"]:
                        STATE["sessions"].append(sid)
                    STATE["speakers"][guest_id].update(pending_id=new_id, copied=copied)
                    save_registry()

        # Only request remote cleanup after the merged profile is safely on disk.
        with STATE_LOCK:
            merge_speakers(guest_id, new_id, name)
        cleanup = everos.delete_user(guest_id) if has_remote else None
        return {"complete": True, "moved": len(pending), "total": len(pending),
                "local_only": not everos.enabled, "everos": result, "cleanup": cleanup,
                "state": get_state(recent_only)}


# ---------- EverOS memory ----------
@app.post("/api/flush")
def flush():
    """Ask EverOS to extract memories for all tracked sessions."""
    with STATE_LOCK:
        sessions = list(STATE["sessions"])
    return {"results": list(IO_POOL.map(everos.flush, sessions))}


@app.get("/api/memories")
def memories(user_id: str):
    futures = [IO_POOL.submit(everos.get, user_id, kind) for kind in ("episode", "profile")]
    ep, pf = [user_result(future.result(), user_id) for future in futures]
    hits = simplify_hits(ep)
    hits["profiles"] = simplify_hits(pf)["profiles"]
    failed = next((r for r in (ep, pf) if not r.get("ok")), None)
    error = None
    if failed:
        error = failed.get("error") or failed.get("note") or "Could not retrieve memories from EverOS."
    return {"user_id": user_id, "sent": ep.get("sent") or pf.get("sent"), "ok": failed is None,
            "status_code": (failed or ep).get("status_code"), "error": error, **hits}


class DeleteIn(BaseModel):
    user_id: str


@app.post("/api/speaker/delete")
def delete_speaker(body: DeleteIn, recent_only: bool = False):
    """Remove one local profile and its turns. Keep remote memories in EverOS."""
    global REGISTRY_EPOCH
    with STATE_LOCK:
        require_idle(body.user_id)
        LAST_ASK.clear()
        STATE["speakers"].pop(body.user_id, None)
        STATE["log"] = [entry for entry in STATE["log"] if entry["speaker_id"] != body.user_id]
        isolator.delete_reference(REFS_DIR, body.user_id)
        save_registry()
        REGISTRY_EPOCH += 1
        return public_state(recent_only)


@app.post("/api/reset")
def reset():
    """Clear local profiles and turns. Keep remote memories in EverOS."""
    global REGISTRY_EPOCH
    with STATE_LOCK:
        if IN_FLIGHT or BINDING:
            raise HTTPException(409, "Memory requests are still in progress. Please try again shortly.")
        LAST_ASK.clear()
        STATE.update(speakers={}, log=[], sessions=[], auto_n=0)
        isolator.clear_references(REFS_DIR)
        save_registry()
        REGISTRY_EPOCH += 1
        return public_state()
