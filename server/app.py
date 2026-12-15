"""EverOS × 3D-Speaker 声纹分人记忆 POC：本地服务。

流程：浏览器录一句话 -> 声纹向量 -> 和登记过的人比对 -> 转写 -> 带着 sender_id 写入 EverOS。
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

import numpy as np
import soundfile as sf
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from .everos import EverOS
from .voiceprint import speech_region

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
REG_FILE = DATA / "registry.json"
MAX_UPLOAD_BYTES = 20 * 1024 * 1024
MIN_MARGIN = 0.08


def env(name, default=""):
    v = os.environ.get(name, "")
    return v if v != "" else default


CFG = {
    "threshold": float(env("MATCH_THRESHOLD", "0.45")),
    "min_seconds": float(env("MIN_SECONDS", "1.0")),
    # 最高分低于这个值，才认为是一个没听过的新声音
    "new_below": float(env("NEW_SPEAKER_BELOW", "0.30")),
    # 新声音至少要这么长才自动建档，太短的片段建出来的声纹不可靠
    "new_min_seconds": float(env("NEW_SPEAKER_MIN_SECONDS", "2.0")),
    "session_mode": env("SESSION_MODE", "per_user"),
    "room_id": env("ROOM_ID", "room_" + datetime.now().strftime("%Y%m%d")),
    "sv_model": env("SV_MODEL_ID", "iic/speech_campplus_sv_zh-cn_16k-common"),
    "asr_on": env("ASR", "on").lower() in ("on", "1", "true", "yes"),
    "keep_last_audio": env("KEEP_LAST_AUDIO", "off").lower() in ("on", "1", "true", "yes"),
    "asr_model": env("ASR_MODEL", "paraformer-zh"),
}
everos = EverOS(env("EVEROS_BASE_URL", "https://api.evermind.ai"), env("EVEROS_API_KEY"),
                env("EVEROS_API_PREFIX", "/api/v2"), env("EVEROS_APP_ID", "voiceprint_poc"),
                env("EVEROS_PROJECT_ID", "default"))

MODELS = {"vp": None, "asr": None, "vp_error": None, "asr_error": None, "loading": True}
VP_LOCK = threading.Lock()
ASR_POOL = ThreadPoolExecutor(max_workers=1, thread_name_prefix="asr")
IO_POOL = ThreadPoolExecutor(max_workers=8, thread_name_prefix="everos")
STATE_LOCK = threading.Lock()    # 注册表读写串行（不包裹网络请求）
STATE = {"speakers": {}, "log": [], "sessions": []}
IN_FLIGHT = Counter()
BINDING = set()
REGISTRY_EPOCH = 0


# ---------- 注册表 ----------
def load_registry():
    saved = {"speakers": {}, "log": [], "sessions": []}
    if REG_FILE.exists():
        saved.update(json.loads(REG_FILE.read_text(encoding="utf-8")))
    STATE.clear()
    STATE.update(saved)


def save_registry():
    """调用方持有 STATE_LOCK。写盘失败时回到上次成功保存的状态。"""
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
    """给页面画声纹条用：取向量前 36 维的绝对值，缩放到 0~1。"""
    a = np.abs(np.asarray(emb[:36], dtype=np.float32))
    return [round(float(x), 3) for x in (a / (a.max() + 1e-9))]


def public_speaker(s, logs):
    return {"id": s["id"], "name": s["name"], "vp_id": s["vp_id"], "guest": s["guest"], "samples": s["n"],
            "strip": strip_of(s["emb"]), "utterances": logs,
            "pending_id": s.get("pending_id")}


def public_state():
    logs = defaultdict(list)
    for entry in STATE["log"]:
        if entry["mode"] == "remember":
            logs[entry["speaker_id"]].append({k: entry[k] for k in ("text", "ts", "written")})
    return {
        "speakers": [public_speaker(s, logs[s["id"]]) for s in STATE["speakers"].values()],
        "config": {"threshold": CFG["threshold"], "min_seconds": CFG["min_seconds"], "new_below": CFG["new_below"],
                   "session_mode": CFG["session_mode"], "room_id": CFG["room_id"]},
        "status": {
            "loading": MODELS["loading"],
            "voiceprint": {"ready": MODELS["vp"] is not None, "model": CFG["sv_model"], "error": MODELS["vp_error"]},
            "asr": {"on": CFG["asr_on"], "ready": MODELS["asr"] is not None, "model": CFG["asr_model"],
                    "error": MODELS["asr_error"]},
            "everos": {"enabled": everos.enabled, "base": everos.base, "app_id": everos.scope["app_id"]},
        },
    }


def session_id(sender_id):
    return CFG["room_id"] if CFG["session_mode"] == "shared" else f'{CFG["room_id"]}__{sender_id}'


def session_for(sender_id):
    sid = session_id(sender_id)
    if sid not in STATE["sessions"]:
        STATE["sessions"].append(sid)
    return sid


# ---------- 音频 ----------
def read_wav(audio: UploadFile) -> np.ndarray:
    data = audio.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "音频文件太大（超过 20MB），请裁短后再试。")
    try:
        with sf.SoundFile(io.BytesIO(data)) as source:
            sr = source.samplerate
            if not 8000 <= sr <= 192000 or source.channels > 8:
                raise HTTPException(400, "请上传 8–192 kHz、最多 8 声道的音频。")
            if source.frames > 120 * sr or source.frames * source.channels > MAX_UPLOAD_BYTES:
                raise HTTPException(413, "音频过长，请截取两分钟以内的片段。")
            wav = source.read(dtype="float32", always_2d=True)
    except (ValueError, RuntimeError, OSError):
        raise HTTPException(400, "读不了这段音频。请用 WAV 文件，或者直接用页面上的麦克风。")
    if not wav.size or not np.isfinite(wav).all():
        raise HTTPException(400, "录音为空或音频数据异常，请重新录制。")
    # 多声道录制时，麦克风可能只在其中一路。
    channel = np.argmax(np.mean(np.square(wav), axis=0))
    wav = wav[:, channel]
    if sr != 16000:
        from scipy.signal import resample_poly
        wav = resample_poly(wav, 16000, sr)
    return np.ascontiguousarray(wav, dtype=np.float32)


def need_vp():
    if MODELS["vp"] is None:
        raise HTTPException(503, MODELS["vp_error"] or "声纹模型还在加载，第一次启动要下载模型，请等一会儿。")
    return MODELS["vp"]


def embed_wav(vp, wav: np.ndarray) -> np.ndarray:
    with VP_LOCK:
        emb = vp.embed(wav)
    if not np.isfinite(emb).all() or np.linalg.norm(emb) < 1e-6:
        raise HTTPException(400, "未能提取有效声纹，请重新录制。")
    return emb


# ---------- 启动 ----------
def load_models():
    try:
        from .voiceprint import Voiceprint
        MODELS["vp"] = Voiceprint(str((ROOT / env("SPEAKER_REPO", "./3D-Speaker")).resolve()), CFG["sv_model"])
    except Exception as e:  # 把原因带到页面上，而不是让服务起不来
        MODELS["vp_error"] = f"声纹模型加载失败：{e}"
    if CFG["asr_on"]:
        try:
            from .asr import ASR
            MODELS["asr"] = ASR(CFG["asr_model"])
        except Exception as e:
            MODELS["asr_error"] = f"转写模型加载失败：{e}"
    MODELS["loading"] = False


@asynccontextmanager
async def lifespan(_app: FastAPI):
    with STATE_LOCK:
        load_registry()
    threading.Thread(target=load_models, daemon=True).start()
    yield


app = FastAPI(title="EverOS x 3D-Speaker voiceprint POC", lifespan=lifespan)


@app.get("/")
def index():
    return FileResponse(ROOT / "web" / "index.html")


@app.get("/api/state")
def get_state():
    with STATE_LOCK:
        return public_state()


class ConfigIn(BaseModel):
    threshold: float


@app.post("/api/config")
def set_config(body: ConfigIn):
    with STATE_LOCK:
        CFG["threshold"] = min(0.95, max(0.05, body.threshold))
        return public_state()


# ---------- 登记 ----------
@app.post("/api/enroll")
def enroll(audio: UploadFile = File(...), user_id: str = Form(...), name: str = Form("")):
    user_id = user_id.strip()
    if not user_id:
        raise HTTPException(400, "user ID 不能为空。")
    vp = need_vp()
    epoch = REGISTRY_EPOCH
    wav = read_wav(audio)
    if len(wav) / 16000 < 3:
        raise HTTPException(400, "登记用的录音太短，至少要 3 秒，建议 8 秒以上。")
    wav, active = speech_region(wav)
    if active < 1.5:
        raise HTTPException(400, "有效声音不足 1.5 秒，请检查麦克风，靠近一点再录。")
    emb = embed_wav(vp, wav)
    with STATE_LOCK:
        check_epoch(epoch)
        require_idle(user_id)
        s = STATE["speakers"].get(user_id)
        if s and s.get("pending_id"):
            raise HTTPException(409, "这个临时档案有未完成的认领，请先重试认领。")
        if s:  # 同一个人再录一次：和已有向量取平均，更稳
            s["emb"] = normalize(np.asarray(s["emb"]) * s["n"] + emb).tolist()
            s["n"] += 1
            s["guest"] = False
            if name:
                s["name"] = name
        else:
            STATE["speakers"][user_id] = {"id": user_id, "name": name or user_id, "vp_id": new_vp_id(),
                                          "guest": False, "emb": emb.tolist(), "n": 1, "created": time.time()}
        save_registry()
        return public_state()


# ---------- 一句话进来 ----------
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
    """只返回属于当前用户的条目，原始请求面板也使用过滤后的响应。"""
    response = res.get("response")
    data = response.get("data") if isinstance(response, dict) else None
    if not isinstance(data, dict):
        return res
    def belongs_to_user(item):
        if not isinstance(item, dict):
            return False
        if item.get("user_id"):
            return item["user_id"] == user_id
        return not item.get("sender_ids") or user_id in item["sender_ids"]

    filtered = dict(data)
    for key in ("episodes", "profiles"):
        if key in data:
            filtered[key] = [item for item in data[key] or [] if belongs_to_user(item)]
    return {**res, "response": {**response, "data": filtered}}


def simplify_hits(res):
    data = (res.get("response") or {}).get("data") if isinstance(res.get("response"), dict) else None
    if not isinstance(data, dict) or not res.get("ok"):
        return {"episodes": [], "profiles": []}
    eps = []
    for e in data.get("episodes") or []:
        eps.append({"summary": e.get("summary") or e.get("episode") or "", "subject": e.get("subject", ""),
                    "score": e.get("score"), "user_id": e.get("user_id"), "sender_ids": e.get("sender_ids"),
                    "facts": [f.get("content", "") for f in (e.get("atomic_facts") or [])]})
    return {"episodes": eps, "profiles": [p.get("profile_data") for p in (data.get("profiles") or [])]}


def check_epoch(epoch):
    if epoch != REGISTRY_EPOCH:
        raise HTTPException(409, "录音处理期间档案已被移除，请重试。")


def require_idle(*ids):
    if any(uid in BINDING or IN_FLIGHT[uid] for uid in ids):
        raise HTTPException(409, "档案正在处理其他请求，请稍后重试。")


def select_speaker(rows, emb, duration, mode, can_update):
    """在注册表锁内作决定。低置信度的声音不参与声纹学习、写入和检索。"""
    if confident(rows, CFG["threshold"]):
        sp = STATE["speakers"][rows[0]["id"]]
        if sp["id"] in BINDING:
            return None, "这个档案正在认领，请稍后再说。"
        if sp["guest"] and sp["n"] < 20 and can_update and mode == "remember":
            sp["emb"] = normalize(np.asarray(sp["emb"]) * sp["n"] + emb).tolist()
            sp["n"] += 1
        return sp, "hit"
    if rows and rows[0]["score"] >= CFG["threshold"]:
        return None, "前两位的声纹分数太接近，请单独再说一句。"
    if rows and rows[0]["score"] >= CFG["new_below"]:
        return None, "相似度低于匹配阈值，请再说一句长一点的话。"
    if mode == "ask":
        return None, "没认出提问的人，请先登记声纹或在「记住」模式下说话。"
    if not can_update:
        return None, "转写还未就绪，请稍后重试。"
    if duration < CFG["new_min_seconds"]:
        return None, f'首次建档需要至少 {CFG["new_min_seconds"]:.1f} 秒，请说长一点。'
    STATE["auto_n"] = STATE.get("auto_n", 0) + 1
    gid = "spk_" + secrets.token_hex(6)
    sp = {"id": gid, "name": f'说话人 {STATE["auto_n"]}', "vp_id": new_vp_id(), "guest": True,
          "emb": emb.tolist(), "n": 1, "created": time.time()}
    STATE["speakers"][gid] = sp
    return sp, "new_guest"


@app.post("/api/utterance")
def utterance(audio: UploadFile = File(...), mode: str = Form("remember")):
    if mode not in ("remember", "ask"):
        raise HTTPException(400, "请选择记住或提问模式。")
    epoch = REGISTRY_EPOCH
    vp = need_vp()
    wav = read_wav(audio)
    speech, active = speech_region(wav)
    duration = len(speech) / 16000
    out = {"status": "ok", "mode": mode, "duration": round(len(wav) / 16000, 2),
           "threshold": CFG["threshold"]}
    if active == 0:
        return {**out, "status": "no_speech", "message": "没有听到声音，请检查麦克风。", "state": get_state()}
    if duration < CFG["min_seconds"] or active < 0.4:
        return {**out, "status": "too_short", "message": "有效声音太短，请再说一句长一点的话。",
                "state": get_state()}

    asr = MODELS["asr"]
    transcription = ASR_POOL.submit(asr.transcribe, wav) if asr else None
    emb = embed_wav(vp, speech)
    try:
        text = transcription.result() if transcription else ""
    except Exception as error:
        return {**out, "status": "no_text", "asr_error": str(error),
                "message": "转写失败，请重试。", "state": get_state()}
    if asr and not text:
        return {**out, "status": "no_speech", "message": "没听清，请再说一次。", "state": get_state()}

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
            return {**out, "status": "unsure", "message": decision,
                    "match": {"rows": rows, "decision": "skipped", "speaker_id": None}, "state": public_state()}

        uid, name = sp["id"], sp["name"]
        out["match"] = {"rows": rows, "decision": decision, "speaker_id": uid}
        if not text:
            if sp["guest"] and not CFG["asr_on"]:
                save_registry()
            return {**out, "status": "no_text", "message": MODELS["asr_error"] or
                    ("转写模型加载中" if CFG["asr_on"] else "转写已关闭，只识别说话人。"), "state": public_state()}

        # 网络中断时仍保留本地原句。写入回执只更新这一条记录。
        entry = {"ts": int(time.time() * 1000), "speaker_id": uid, "text": text,
                 "mode": mode, "written": False}
        sid = session_for(uid) if mode == "remember" else None
        STATE["log"].append(entry)
        save_registry()
        IN_FLIGHT[uid] += 1

    try:
        if mode == "ask":
            res = user_result(everos.search(uid, text), uid)
            out["hits"] = simplify_hits(res)
        else:
            res = everos.add(sid, uid, name, text, entry["ts"])
        with STATE_LOCK:
            if mode == "remember" and res.get("ok"):
                entry["written"] = True
                save_registry()
            return {**out, "everos": res, "state": public_state()}
    finally:
        with STATE_LOCK:
            IN_FLIGHT[uid] -= 1
            if not IN_FLIGHT[uid]:
                del IN_FLIGHT[uid]


@app.post("/api/identify")
def identify(audio: UploadFile = File(...)):
    """只点亮明确命中的说话人，不转写、建档或更新声纹。"""
    vp = need_vp()
    speech, active = speech_region(read_wav(audio))
    if len(speech) / 16000 < CFG["min_seconds"] or active < 0.4:
        return {"speaker_id": None, "score": None}
    emb = embed_wav(vp, speech)
    with STATE_LOCK:
        rows = match(emb)
        uid = rows[0]["id"] if confident(rows, CFG["threshold"]) else None
        return {"speaker_id": uid, "score": rows[0]["score"] if rows else None}


# ---------- 临时档案认领 ----------
class BindIn(BaseModel):
    guest_id: str
    user_id: str
    name: str = ""


@contextmanager
def reserve_binding(guest_id, new_id):
    """迁移过程中只保护涉及的两个档案，其他人仍可正常说话。"""
    with STATE_LOCK:
        require_idle(guest_id, new_id)
        BINDING.update((guest_id, new_id))
    try:
        yield
    finally:
        with STATE_LOCK:
            BINDING.difference_update((guest_id, new_id))


def merge_speakers(guest_id, new_id, name):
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
    if CFG["session_mode"] != "shared":
        STATE["sessions"] = [sid for sid in STATE["sessions"] if not sid.endswith("__" + guest_id)]
    save_registry()


@app.post("/api/bind")
def bind(body: BindIn):
    guest_id, new_id = body.guest_id, body.user_id.strip()
    if not new_id or new_id == guest_id:
        raise HTTPException(400, "请填写与临时 ID 不同的 user ID。")
    with reserve_binding(guest_id, new_id):
        with STATE_LOCK:
            guest = STATE["speakers"].get(guest_id)
            if not guest or not guest["guest"]:
                raise HTTPException(404, "没有这个临时档案。")
            if guest.get("pending_id", new_id) != new_id:
                raise HTTPException(409, "已有部分记忆迁移，请使用上次的 user ID 继续。")
            target = STATE["speakers"].get(new_id)
            if target and target.get("pending_id"):
                raise HTTPException(409, "目标档案有未完成的认领，请先完成它。")
            name = target["name"] if target else (body.name.strip() or new_id)
            pending = [entry for entry in STATE["log"]
                       if entry["speaker_id"] == guest_id and entry["mode"] == "remember"]
            copied = guest.get("copied", 0)
            has_remote = any(entry["written"] for entry in pending)
            if not everos.enabled and (has_remote or copied):
                raise HTTPException(409, "已有云端记忆，请连接 EverOS 后重试认领。")

        # 按原顺序写入。每收到一次成功回执就保存进度，重试时跳过已确认的前缀。
        result = None
        if everos.enabled:
            for entry in pending[copied:]:
                result = everos.add(session_id(new_id), new_id, name, entry["text"], entry["ts"])
                with STATE_LOCK:
                    if not result.get("ok"):
                        return {"complete": False, "moved": copied, "total": len(pending),
                                "everos": result, "cleanup": None, "state": public_state()}
                    copied += 1
                    session_for(new_id)
                    STATE["speakers"][guest_id].update(pending_id=new_id, copied=copied)
                    save_registry()

        # 只有新档案已写入且本地已成功落盘，才可清理原 ID。
        with STATE_LOCK:
            merge_speakers(guest_id, new_id, name)
        cleanup = everos.delete_user(guest_id) if has_remote else None
        return {"complete": True, "moved": len(pending), "total": len(pending),
                "local_only": not everos.enabled, "everos": result, "cleanup": cleanup, "state": get_state()}


# ---------- EverOS 侧 ----------
@app.post("/api/flush")
def flush():
    """让 EverOS 现在就把各个 session 里的话提取成记忆。"""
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
        error = failed.get("error") or failed.get("note") or "EverOS 读取失败"
    return {"user_id": user_id, "sent": ep.get("sent") or pf.get("sent"), "ok": failed is None,
            "status_code": (failed or ep).get("status_code"), "error": error, **hits}


class DeleteIn(BaseModel):
    user_id: str


@app.post("/api/speaker/delete")
def delete_speaker(body: DeleteIn):
    """只删本地的声纹和记录，不动 EverOS 里的记忆。"""
    global REGISTRY_EPOCH
    with STATE_LOCK:
        require_idle(body.user_id)
        STATE["speakers"].pop(body.user_id, None)
        STATE["log"] = [entry for entry in STATE["log"] if entry["speaker_id"] != body.user_id]
        save_registry()
        REGISTRY_EPOCH += 1
        return public_state()


@app.post("/api/reset")
def reset():
    """清空本地声纹库和记录，不动 EverOS 里的记忆。"""
    global REGISTRY_EPOCH
    with STATE_LOCK:
        if IN_FLIGHT or BINDING:
            raise HTTPException(409, "还有正在处理的记忆，请稍后重试。")
        STATE.update(speakers={}, log=[], sessions=[], auto_n=0)
        save_registry()
        REGISTRY_EPOCH += 1
        return public_state()
