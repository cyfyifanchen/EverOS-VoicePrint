"""Offline route and storage tests. Run with python -m unittest discover -s tests -v."""

import io
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from pathlib import Path
from unittest.mock import Mock, patch

import numpy as np
import requests
import soundfile as sf
from fastapi import HTTPException, UploadFile


def response(body, status=200):
    return Mock(spec=requests.Response, status_code=status, json=Mock(return_value=body))


def ack(status="accumulated", count=1, code=200):
    return response({"data": {"message_count": count, "status": status}}, code)


def wav(seconds=4, rate=16000, silence=False):
    samples = np.arange(int(seconds * rate))
    tone = np.sin(samples * (440 * 2 * np.pi / rate)) * (0 if silence else 0.25)
    stream = io.BytesIO()
    sf.write(stream, tone, rate, format="WAV")
    stream.seek(0)
    return UploadFile(file=stream, filename="synthetic.wav")


def guest(uid, embedding=(1, 0)):
    return {"id": uid, "name": uid, "guest": True, "emb": list(embedding),
            "n": 1, "vp_id": "vp_" + uid}


class VoiceprintTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # app.py resolves .env and data/ from its source path at import time.
        # Import an isolated copy so even reset() cannot touch a real registry.
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        package = root / "_voiceprint_test_server"
        package.mkdir()
        for src in (Path(__file__).resolve().parents[1] / "server").glob("*.py"):
            shutil.copyfile(src, package / src.name)
        with patch.object(sys, "path", [str(root), *sys.path]), patch.dict(os.environ, clear=True):
            from _voiceprint_test_server import app

        for name in list(sys.modules):
            if name == package.name or name.startswith(package.name + "."):
                cls.addClassCleanup(sys.modules.pop, name, None)
        if app.ROOT != root or app.REG_FILE.parent != root / "data":
            raise RuntimeError("Refusing to run against a non-test registry")
        cls.addClassCleanup(app.ASR_POOL.shutdown)
        cls.addClassCleanup(app.IO_POOL.shutdown)
        cls.app = app

    def setUp(self):
        app = self.app
        post = patch.object(requests.Session, "post", side_effect=AssertionError("Unexpected POST"))
        self.http = post.start()
        self.addCleanup(post.stop)
        app.everos = app.EverOS("https://test.invalid", "", "/api/v2", "app", "project")
        app.CFG.update(room_id="room", session_mode="per_user", asr_on=True, keep_last_audio=False)
        self.voice, self.asr = Mock(), Mock()
        self.voice.embed.return_value = np.array([1, 0], dtype=np.float32)
        self.asr.transcribe.return_value = "test"
        app.MODELS.update(vp=self.voice, asr=self.asr, loading=False)
        app.reset()

    def tearDown(self):
        self.assertFalse(self.app.BINDING)
        self.assertFalse(self.app.IN_FLIGHT)

    def assert_http(self, code, func, *args):
        with self.assertRaises(HTTPException) as error:
            func(*args)
        self.assertEqual(error.exception.status_code, code)

    def seed_guest(self, written=True):
        app = self.app
        app.STATE["speakers"]["guest"] = guest("guest")
        app.session_for("guest")
        for i, text in enumerate(["first", "second"]):
            app.STATE["log"].append({"speaker_id": "guest", "ts": 1800000000000 + i,
                                     "text": text, "mode": "remember", "written": written})
        app.save_registry()

    def bind(self, uid="owner"):
        return self.app.bind(self.app.BindIn(guest_id="guest", user_id=uid, name="Owner"))

    def seed_handoff(self):
        app = self.app
        app.enroll(wav(), "001", "Lee")
        self.asr.transcribe.return_value = "Send the signed build on Friday."
        self.http.side_effect = [ack()]
        app.utterance(wav(), "remember")
        self.http.reset_mock()
        return app.handoff.ContextIn(user_id="001", query=" signed build ")

    def test_recent_state_keeps_four_per_speaker_without_truncating_history(self):
        app = self.app
        self.seed_handoff()
        entry, = app.STATE["log"]
        app.STATE["speakers"]["002"] = guest("002", (0, 1))
        app.STATE["log"] = [
            dict(entry, speaker_id=uid, text=uid + str(i), session_id="room__" + uid)
            for i in range(6) for uid in ("001", "002")
        ] + [dict(entry, mode="ask", text="question")]
        self.http.side_effect = [ack()]
        self.asr.transcribe.return_value = "latest"
        recent = app.utterance(wav(), "remember", recent_only=True)["state"]
        self.assertEqual(recent, app.get_state(recent_only=True))
        app.load_registry()
        full = app.get_state()["speakers"]
        self.assertEqual([len(s["utterances"]) for s in full], [7, 6])
        self.assertEqual(len(app.handoff_turns()["turns"]), 13)
        for card, speaker in zip(recent["speakers"], full):
            self.assertEqual(card["utterances"], speaker["utterances"][-4:])

    def test_handoff_only_lists_current_room_statements(self):
        app = self.app
        body = self.seed_handoff()
        turn, = app.STATE["log"]
        legacy = dict(turn, text="legacy")
        legacy.pop("session_id")
        app.STATE["log"].extend([legacy, dict(turn, mode="ask"), dict(turn, session_id="old__001")])
        snapshot = app.handoff_turns()
        self.assertEqual(snapshot["room"], "room")
        self.assertEqual(snapshot["turns"], [{"id": "001", "name": "Lee", "guest": False,
                                              "text": turn["text"], "ts": turn["ts"], "written": True}])
        with patch.dict(app.CFG, room_id="next"):
            self.assertEqual(app.handoff_turns()["turns"], [])
            self.assert_http(404, app.handoff_context, body)
        self.http.assert_not_called()

    def test_handoff_filters_buffer_and_personal_evidence_with_optional_sources_off(self):
        app = self.app
        body = self.seed_handoff()
        owner = dict(app.everos.scope, user_id="001")
        msg = dict(app.everos.scope, sender_id="001", role="user", session_id="room__001", content="Friday")
        episode = dict(owner, sender_ids=["001"], summary="Release", atomic_facts=[{"content": "Signed"}])
        profile = dict(owner, profile_data={"summary": "Prefers PDF"})
        data = {
            "unprocessed_messages": [msg, dict(msg, sender_id="002"), dict(msg, role="assistant"),
                                     dict(msg, session_id="old__001"), dict(msg, project_id="other")],
            "episodes": [episode, dict(episode, user_id="002"), dict(episode, sender_ids=["001", "002"]),
                         dict(episode, stale=True), dict(episode, sender_id="002"),
                         dict(episode, app_id="other"), dict(episode, user_id=None, sender_ids=[])],
            "profiles": [profile, dict(profile, stale=True), dict(profile, user_id="002"),
                         dict(profile, sender_id="002"), dict(profile, sender_ids=["001", "002"]),
                         dict(profile, project_id="other"), dict(owner, profile_data={"summary": "(no summary)"})],
        }
        self.http.side_effect = lambda *args, **kwargs: response({"data": data})
        result = app.handoff_context(body)
        self.assertEqual([m["text"] for m in result["working"]["items"]], ["Friday"])
        item, = result["personal"]["episodes"]
        self.assertEqual((item["summary"], item["facts"]), ("Release", ["Signed"]))
        self.assertEqual([p["summary"] for p in result["personal"]["profiles"]], ["Prefers PDF"])
        self.assertTrue(result["knowledge"]["disabled"] and result["agent"]["disabled"])
        payloads = [call.kwargs["json"] for call in self.http.call_args_list]
        self.assertCountEqual([p.get("filters") for p in payloads], [None, {"session_id": "room__001"}])
        self.assertTrue(all(p["user_id"] == "001" and p["query"] == "signed build" for p in payloads))

    def test_handoff_keeps_other_sources_when_knowledge_fails(self):
        app = self.app
        body = self.seed_handoff()

        def search(url, **kwargs):
            payload = kwargs["json"]
            self.assertEqual(payload["query"], "signed build")
            if url.endswith("/knowledge/search"):
                self.assertNotIn("user_id", payload)
                raise requests.Timeout("private details")
            if "agent_id" in payload:
                self.assertNotIn("user_id", payload)
                case = dict(app.everos.scope, agent_id="editor", id="c1", task_intent="Check signature")
                return response({"data": {"agent_cases": [case], "agent_skills": []}})
            return response({"data": {"episodes": [], "unprocessed_messages": []}})

        self.http.side_effect = search
        with patch.dict(app.CFG, knowledge=True, agent_id="editor"):
            result = app.handoff_context(body)
        self.assertFalse(result["knowledge"]["ok"])
        self.assertNotIn("private details", json.dumps(result))
        self.assertTrue(all(result[source]["ok"] for source in ("working", "personal", "agent")))
        self.assertEqual(result["agent"]["items"][0]["id"], "c1")
        self.assertEqual(self.http.call_count, 4)

    def test_handoff_rejects_guest_and_offline_lookup_before_network(self):
        app = self.app
        body = self.seed_handoff()
        with patch.dict(app.STATE["speakers"]["001"], guest=True):
            self.assert_http(409, app.handoff_context, body)
        app.everos.enabled = False
        self.assert_http(409, app.handoff_context, body)
        self.http.assert_not_called()

    def test_english_default_and_mandarin_override(self):
        from _voiceprint_test_server import asr

        self.assertEqual(self.app.CFG["asr_model"], "paraformer-en")
        backend = Mock()
        with patch.dict(sys.modules, {"funasr": backend}), patch.object(asr, "fetch", side_effect=lambda name: name):
            asr.ASR()
            self.assertIn("nat-en-16k", backend.AutoModel.call_args.kwargs["model"])
            asr.ASR("paraformer-zh")
            self.assertIn("nat-zh-cn-16k", backend.AutoModel.call_args.kwargs["model"])

    def test_asr_logs_warning_when_optional_components_fail(self):
        from _voiceprint_test_server import asr

        backend = Mock()

        def fail_punc(model_id):
            if model_id == asr.NAMES["ct-punc"]:
                raise RuntimeError("offline cache miss")
            return model_id

        with patch.dict(sys.modules, {"funasr": backend}), patch.object(asr, "fetch", side_effect=fail_punc):
            with self.assertLogs(asr.log, level="WARNING") as logs:
                instance = asr.ASR()
        self.assertEqual(instance.missing_optional, ["ct-punc"])
        self.assertNotIn("punc_model", backend.AutoModel.call_args.kwargs)
        self.assertIn("vad_model", backend.AutoModel.call_args.kwargs)
        self.assertTrue(any("ct-punc" in msg for msg in logs.output))

    def test_same_question_uses_each_speakers_id(self):
        app = self.app
        people = [("001", [1, 0], "I like coffee."), ("002", [0, 1], "I like tea.")]
        hits = [{"user_id": uid, "summary": text} for uid, _, text in people]
        search = response({"data": {"episodes": hits}})
        self.http.side_effect = [ack(), ack(), search, search]
        for uid, vector, words in people:
            self.voice.embed.return_value = np.array(vector, dtype=np.float32)
            app.enroll(wav(), uid, uid)
            self.asr.transcribe.return_value = words
            result = app.utterance(wav(), "remember")
            self.assertEqual(result["match"]["speaker_id"], uid)
            self.assertNotIn("reply", result)
            payload = self.http.call_args.kwargs["json"]
            self.assertEqual(payload["session_id"], "room__" + uid)
            message, = payload["messages"]
            self.assertEqual((message["sender_id"], message["content"]), (uid, words))
        self.asr.transcribe.return_value = "What do I like?"
        for uid, vector, words in people:
            self.voice.embed.return_value = np.array(vector, dtype=np.float32)
            result = app.utterance(wav(), "ask")
            self.assertEqual(result["reply"]["text"], words.replace("I like", "You told me you like"))
            self.assertTrue(self.http.call_args.args[0].endswith("/memory/search"))
            payload = self.http.call_args.kwargs["json"]
            self.assertEqual((payload["user_id"], payload["query"]), (uid, "What do I like?"))
        self.assertNotIn("You told me", app.REG_FILE.read_text(encoding="utf-8"))

    def test_follow_up_links_only_the_last_matching_question_and_never_the_reply(self):
        app = self.app
        self.seed_guest()
        self.voice.embed.return_value = np.array([0, 1], dtype=np.float32)
        app.enroll(wav(), "other", "Alex")
        self.voice.embed.return_value = np.array([1, 0], dtype=np.float32)
        first, follow = "我喜欢喝什么咖啡？", "那要加糖吗？"
        self.asr.transcribe.side_effect = [first, follow, follow, first, follow, first, follow, first, follow]
        search = response({"data": {"episodes": [{"user_id": "guest", "summary": "用户喜欢无糖咖啡。"}]}})
        self.http.side_effect = lambda *args, **kwargs: search

        def ask(handle=None):
            result = app.utterance(wav(), "ask", handle)
            return result.get("ask_handle"), result["everos"]["request"]["query"]

        token, _ = ask()
        self.assertTrue(token)
        self.assertEqual(ask(token)[1], first + " " + follow)
        self.assertEqual(app.STATE["log"][-1]["text"], follow)
        self.assertNotIn(token, app.REG_FILE.read_text(encoding="utf-8"))
        self.assertEqual(ask(token)[1], follow)  # Already consumed.
        token, _ = ask()
        self.assertEqual(ask("another-tab")[1], follow)
        token, _ = ask()
        app.LAST_ASK["expires"] = 0
        self.assertEqual(ask(token)[1], follow)
        token, _ = ask()
        self.voice.embed.return_value = np.array([0, 1], dtype=np.float32)
        self.assertEqual(ask(token), (None, follow))
        self.assertFalse(app.LAST_ASK)

    def test_uncertain_speaker_invalidates_a_pending_follow_up(self):
        app = self.app
        self.seed_guest()
        started, finish = threading.Event(), threading.Event()

        def hold_search(*args, **kwargs):
            started.set()
            self.assertTrue(finish.wait(10))
            return response({"data": {"episodes": [{"user_id": "guest", "summary": "I like tea."}]}})

        self.http.side_effect = hold_search
        with ThreadPoolExecutor(max_workers=1) as pool:
            earlier = pool.submit(app.utterance, wav(), "ask")
            try:
                self.assertTrue(started.wait(3))
                self.voice.embed.return_value = np.array([0, 1], dtype=np.float32)
                self.assertEqual(app.utterance(wav(), "ask")["status"], "unsure")
            finally:
                finish.set()
            self.assertNotIn("ask_handle", earlier.result())
        self.assertFalse(app.LAST_ASK)

    def test_model_sees_only_scoped_summaries_and_uses_its_own_key(self):
        app = self.app
        self.seed_guest()
        self.asr.transcribe.return_value = "What do I like?"
        hit = {"user_id": "guest", "summary": "I like tea.", "atomic_facts": [{"content": "private"}]}
        data = {
            "episodes": [hit, dict(hit, summary="private", stale=True), {"summary": "private"},
                         dict(hit, summary="private", sender_ids=["guest", "other"]),
                         dict(hit, summary="private", sender_id="other"),
                         dict(hit, summary="private", project_id="other")],
            "profiles": [{"user_id": "guest", "profile_data": "private"}],
            "unprocessed_messages": [{"content": "private"}],
        }
        self.http.side_effect = [response({"data": data}),
                                 response({"choices": [{"message": {"content": "You like tea."}}]})]
        app.everos.key = "everos-secret"
        model = app.Replies("https://model.invalid/v1", "demo", "reply-secret")
        with patch.object(app, "replies", model):
            result = app.utterance(wav(), "ask")
        self.assertEqual(result["state"]["status"]["reply"], {"model_enabled": True})
        self.assertEqual(result["reply"], {"text": "You like tea.", "lang": "en-US", "source": "model"})
        self.assertNotIn("secret", json.dumps(result))
        search, generate = self.http.call_args_list
        self.assertTrue(search.args[0].endswith("/memory/search"))
        self.assertEqual(generate.args[0], "https://model.invalid/v1/chat/completions")
        self.assertEqual(generate.kwargs["headers"], {"Authorization": "Bearer reply-secret"})
        self.assertEqual(json.loads(generate.kwargs["json"]["messages"][1]["content"]),
                         {"question": "What do I like?", "memories": ["I like tea."]})
        self.assertNotIn("private", str(generate.kwargs))
        self.assertNotIn("You like tea.", app.REG_FILE.read_text(encoding="utf-8"))

    def test_no_model_for_empty_filtered_search_and_no_speech_on_failures(self):
        self.seed_guest()
        mixed = {"user_id": "guest", "sender_ids": ["guest", "other"], "summary": "private"}
        self.http.side_effect = [response({"data": {"episodes": [mixed]}}),
                                 response({"data": {"episodes": 42}}),
                                 response({"error": "private"}, status=500), requests.Timeout()]
        model = self.app.Replies("https://model.invalid/v1", "demo")
        with patch.object(self.app, "replies", model):
            self.assertEqual(self.app.utterance(wav(), "ask")["reply"]["source"], "no_match")
            for _ in range(3):
                self.assertNotIn("reply", self.app.utterance(wav(), "ask"))
        self.assertTrue(all(call.args[0].endswith("/memory/search") for call in self.http.call_args_list))

    def test_empty_cloud_key_previews_requests_without_network(self):
        app = self.app
        app.everos = app.EverOS("https://API.EVERMIND.AI/", " ", "/api/v2", "app", "project")
        self.assertEqual(app.get_state()["status"]["everos"]["backend"], "offline")
        self.seed_guest(written=False)
        for mode in ("remember", "ask"):
            result = app.utterance(wav(), mode)
            self.assertFalse(result["everos"]["sent"])
            self.assertNotIn("reply", result)
        self.assertFalse(app.STATE["log"][-2]["written"])
        self.http.assert_not_called()

    def test_backend_selection_scope_and_search_method(self):
        app = self.app
        cloud = "https://api.evermind.ai"
        local = "http://127.0.0.1:8000"
        cases = [
            (cloud, "example-key", "auto", "cloud", "hybrid"),
            (local, "", "auto", "self-hosted", "keyword"),
            (local, "", "hybrid", "self-hosted", "hybrid"),
            (cloud, "example-key", "keyword", "cloud", "keyword"),
        ]
        for url, key, method, backend, effective in cases:
            with self.subTest(backend=backend, method=method):
                app.everos = app.EverOS(url, key, "/api/v2", "demo", "test", method)
                status = app.get_state()["status"]["everos"]
                self.assertEqual((status["backend"], status["search_method"]), (backend, effective))
                self.assertNotIn("example-key", json.dumps(status))
                auth = app.everos._session().headers.get("Authorization")
                self.assertEqual(auth, "Bearer " + key if key else None)
                self.http.side_effect = [response({"data": {"episodes": []}})]
                result = app.everos.search("001", "coffee")
                self.assertTrue(result["ok"])
                self.assertEqual(self.http.call_args.args[0], url + "/api/v2/memory/search")
                self.assertEqual(result["request"], {
                    "app_id": "demo", "project_id": "test", "user_id": "001",
                    "query": "coffee", "method": effective, "top_k": 5, "include_profile": True,
                })
        with self.assertRaisesRegex(ValueError, "EVEROS_SEARCH_METHOD"):
            app.EverOS(local, "", "/api/v2", "demo", "test", "typo")

    def test_flush_distinguishes_extraction_from_pending_and_invalid_results(self):
        for code, status, ok, queued in [
            (200, "extracted", True, False), (200, "no_extraction", True, False),
            (202, "queued", False, True), (200, "unknown", False, False),
        ]:
            with self.subTest(status=status):
                self.http.side_effect = [response({"data": {"status": status}}, code)]
                result = self.app.everos.flush("room__001")
                self.assertEqual(result["ok"], ok)
                self.assertEqual(result.get("queued", False), queued)
                self.assertEqual(result["request"]["session_id"], "room__001")

    def test_add_requires_explicit_acknowledgement(self):
        cases = [
            (ack(), True), (ack("extracted"), True), (ack("queued", code=202), False),
            (ack(count=0), False), (ack(code=503), False), (response({"error": "failed"}), False),
            (response({"status": 17, "data": {"message_count": 1, "status": "accumulated"}}), False),
            (requests.Timeout(), False),
        ]
        for result, expected in cases:
            with self.subTest(result=result):
                self.http.side_effect = [result]
                record = self.app.everos.add("s", "u", "U", "text", 1800000000000)
                self.assertEqual(record["ok"], expected)
                self.assertFalse(record["request"]["async_mode"])

    def test_guest_claim_resumes_after_restart(self):
        app = self.app
        self.seed_guest()
        app.STATE["sessions"].append("yesterday__guest")
        self.http.side_effect = [ack(), requests.Timeout(), ack(), response({"data": {}})]
        result = self.bind()
        self.assertFalse(result["complete"])
        self.assertEqual(result["moved"], 1)
        self.assertEqual(self.http.call_count, 2)
        app.STATE.clear()
        app.load_registry()
        self.assertEqual(app.STATE["speakers"]["guest"]["pending_id"], "owner")
        self.assert_http(409, self.bind, "other")
        self.assertTrue(all(row["speaker_id"] == "guest" for row in app.STATE["log"]))
        result = self.bind()
        self.assertTrue(result["complete"])
        self.assertTrue(result["cleanup"]["ok"])
        posts = self.http.call_args_list
        self.assertTrue(posts[-1].args[0].endswith("/memory/delete"))
        self.assertEqual(posts[-1].kwargs["json"]["user_id"], "guest")
        self.assertEqual([call.kwargs["json"]["messages"][0]["content"] for call in posts[:-1]],
                         ["first", "second", "second"])
        app.load_registry()
        self.assertEqual(list(app.STATE["speakers"]), ["owner"])
        self.assertTrue(all(row["speaker_id"] == "owner" and row["written"] for row in app.STATE["log"]))
        self.assertEqual(app.STATE["sessions"], ["room__owner"])
        self.assert_http(404, self.bind)

    def test_guest_claim_keeps_previous_meetings_out_of_this_handoff(self):
        app = self.app
        self.seed_guest()
        app.STATE["log"][0]["session_id"] = "previous__guest"
        app.STATE["log"][1]["session_id"] = "room__guest"
        self.http.side_effect = [ack(), ack(), response({"data": {}})]
        self.assertTrue(self.bind()["complete"])
        sessions = [r.kwargs["json"]["session_id"] for r in self.http.call_args_list[:-1]]
        self.assertEqual(sessions, ["previous__owner", "room__owner"])
        self.assertEqual(app.STATE["sessions"], sessions)
        self.assertEqual([t["text"] for t in app.handoff_turns()["turns"]], ["second"])
        with patch.dict(app.CFG, room_id="previous"):
            self.assertEqual([t["text"] for t in app.handoff_turns()["turns"]], ["first"])

    def test_offline_claim_preserves_unsent_status_and_blocks_remote_migration(self):
        self.seed_guest(written=False)
        self.app.everos.enabled = False
        result = self.bind()
        self.assertTrue(result["complete"] and result["local_only"])
        self.assertTrue(all(not row["written"] for row in self.app.STATE["log"]))
        self.app.reset()
        self.seed_guest()
        self.assert_http(409, self.bind)
        self.assertIn("guest", self.app.STATE["speakers"])
        self.http.assert_not_called()

    def test_ambiguous_voices_neither_write_nor_query(self):
        app = self.app
        self.seed_guest()
        app.STATE["speakers"]["similar"] = guest("similar", (.96, .28))
        before = deepcopy(app.STATE)
        for vector in ([1, 0], [.36, -.933]):
            self.voice.embed.return_value = np.array(vector)
            for mode in ("remember", "ask"):
                result = app.utterance(wav(), mode)
                self.assertEqual(result["status"], "unsure")
                self.assertNotIn("reply", result)
            self.assertIsNone(app.identify(wav())["speaker_id"])
        self.voice.embed.return_value = np.array([0, -1])
        self.assertEqual(app.utterance(wav(), "ask")["status"], "unsure")
        self.assertEqual(app.STATE, before)
        self.http.assert_not_called()

    def test_silence_and_short_audio_skip_inference(self):
        app = self.app
        self.assert_http(400, app.enroll, wav(silence=True), "owner", "Owner")
        self.assertIsNone(app.identify(wav(silence=True))["speaker_id"])
        self.assertEqual(app.utterance(wav(silence=True), "remember")["status"], "no_speech")
        self.assertEqual(app.utterance(wav(seconds=.6), "remember")["status"], "too_short")
        self.voice.embed.assert_not_called()
        self.asr.transcribe.assert_not_called()
        self.http.assert_not_called()

    def test_resampling_preserves_duration(self):
        for rate in (44100, 48000):
            self.assertEqual(self.app.read_wav(wav(rate=rate)).shape, (64000,))

    def test_failed_transcription_does_not_create_a_guest(self):
        self.asr.transcribe.side_effect = ValueError("ASR unavailable")
        self.assertEqual(self.app.utterance(wav(), "remember")["status"], "no_text")
        self.assertFalse(self.app.STATE["speakers"])
        self.assertFalse(self.app.STATE["log"])
        self.http.assert_not_called()

    def test_discard_results_owned_by_another_speaker(self):
        self.seed_guest()
        ids = ["guest", "foreign"]
        data = {
            "episodes": [{"user_id": uid, "summary": uid} for uid in ids],
            "profiles": [{"user_id": uid, "profile_data": uid} for uid in ids],
        }
        data["episodes"].extend([
            {"sender_ids": ["foreign"], "summary": "foreign"},
            {"user_id": "guest", "sender_ids": ["guest", "foreign"], "summary": "foreign"},
            {"user_id": "guest", "project_id": "other", "summary": "foreign"},
            {"sender_ids": "foreign-guest", "summary": "foreign"},
            {"summary": "foreign"},
            {"user_id": None, "sender_ids": ["guest"], "summary": "attributed by sender"},
        ])
        data["profiles"].append({"profile_data": "foreign"})
        data["unprocessed_messages"] = [{"sender_id": "guest", "session_id": "other", "content": "foreign"}]
        data["profiles"].append({"user_id": "guest", "stale": True, "profile_data": "foreign"})
        data["agent_cases"] = [{"agent_id": "any", "task_intent": "foreign"}]
        self.http.side_effect = lambda *args, **kwargs: response({"data": data})
        result = self.app.utterance(wav(), "ask")
        self.assertEqual(result["hits"]["profiles"], ["guest"])
        self.assertEqual([e["summary"] for e in result["hits"]["episodes"]], ["guest", "attributed by sender"])
        self.assertNotIn("foreign", json.dumps(result))
        self.assertNotIn("foreign", json.dumps(self.app.memories("guest")))

    def test_pending_requests_block_conflicting_writes_but_allow_reads(self):
        app = self.app
        for sending in ("utterance", "bind"):
            app.reset()
            self.seed_guest()
            started, finish = threading.Event(), threading.Event()

            def block(url, **kwargs):
                started.set()
                self.assertTrue(finish.wait(10))
                return ack() if url.endswith("/add") else response({"data": {}})

            self.http.side_effect = block
            with ThreadPoolExecutor(max_workers=2) as pool:
                task = pool.submit(self.bind) if sending == "bind" else pool.submit(app.utterance, wav(), "remember")
                try:
                    self.assertTrue(started.wait(3))
                    self.assert_http(409, self.bind)
                    self.assert_http(409, app.reset)
                    self.assert_http(409, app.delete_speaker, app.DeleteIn(user_id="guest"))
                    self.assert_http(409, app.enroll, wav(), "guest", "Guest")
                    self.assertIn("speakers", pool.submit(app.get_state).result(timeout=2))
                    pool.submit(app.identify, wav()).result(timeout=2)
                    if sending == "bind":
                        self.assert_http(409, app.delete_speaker, app.DeleteIn(user_id="owner"))
                        self.assertEqual(app.utterance(wav(), "remember")["status"], "unsure")
                finally:
                    finish.set()
                task.result(timeout=3)

    def test_failed_save_restores_registry(self):
        self.seed_guest()
        before = self.app.REG_FILE.read_bytes()
        with patch.object(os, "replace", side_effect=OSError("disk full")):
            with self.assertRaises(OSError):
                self.app.reset()
        self.assertEqual(self.app.REG_FILE.read_bytes(), before)
        self.assertEqual(self.app.STATE, json.loads(before))

    def test_guest_cannot_claim_its_own_id(self):
        self.seed_guest()
        self.assert_http(400, self.bind, "guest")
        self.assertIn("guest", self.app.STATE["speakers"])
        self.http.assert_not_called()
