"""Offline unit tests for optional VoxLock voice isolation and multi-speaker overlap separation."""

import io
import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import numpy as np
import requests
import soundfile as sf
from fastapi import UploadFile

from server import isolator


def make_wav(seconds=4.0, rate=16000, freq=440.0, amp=0.25):
    samples = np.arange(int(seconds * rate))
    tone = (np.sin(samples * (freq * 2 * np.pi / rate)) * amp).astype(np.float32)
    stream = io.BytesIO()
    sf.write(stream, tone, rate, format="WAV")
    stream.seek(0)
    return UploadFile(file=stream, filename="clip.wav")


def ack(status="accumulated", count=1, code=200):
    return Mock(spec=requests.Response, status_code=code,
                json=Mock(return_value={"data": {"message_count": count, "status": status}}))


class IsolatorHelperTests(unittest.TestCase):
    def test_mode_and_precision_normalization_fail_safe(self):
        self.assertEqual(isolator.normalize_mode("MULTI"), "multi")
        self.assertEqual(isolator.normalize_mode("target"), "target")
        self.assertEqual(isolator.normalize_mode("unknown"), "off")
        self.assertEqual(isolator.normalize_precision("FP16"), "fp16")
        self.assertEqual(isolator.normalize_precision("bogus"), "int8")

    def test_ref_filename_hashes_unsafe_ids_and_roundtrips_3s_window(self):
        name = isolator.ref_filename("../../etc/passwd")
        self.assertTrue(name.startswith("ref_") and name.endswith(".wav"))
        self.assertNotIn("/", name)
        self.assertNotIn("..", name)

        with tempfile.TemporaryDirectory() as tmp:
            refs_dir = Path(tmp)
            # 5s clip whose loudest 3s sits at the end
            quiet = np.full(int(2 * 16000), 0.01, dtype=np.float32)
            loud = np.full(int(3 * 16000), 0.4, dtype=np.float32)
            saved = isolator.save_reference(refs_dir, "maya", np.concatenate([quiet, loud]))
            self.assertIsNotNone(saved)
            loaded = isolator.load_reference(refs_dir, "maya")
            self.assertEqual(len(loaded), isolator.MIN_SAMPLES)
            self.assertGreater(float(np.mean(np.abs(loaded))), 0.3)

            # Too-short clip returns None
            self.assertIsNone(isolator.save_reference(refs_dir, "short", np.ones(16000, dtype=np.float32)))

            isolator.delete_reference(refs_dir, "maya")
            self.assertIsNone(isolator.load_reference(refs_dir, "maya"))

    def test_trim_quiet_edges_removes_low_energy_bleed_tail(self):
        sr = 16000
        speech = (np.sin(np.arange(int(1.6 * sr)) * 0.1) * 0.35).astype(np.float32)
        bleed = (np.sin(np.arange(int(1.0 * sr)) * 0.1) * 0.015).astype(np.float32)
        trimmed = isolator.trim_quiet_edges(np.concatenate([speech, bleed]), pad_ms=100)
        self.assertLess(len(trimmed), int(2.0 * sr))
        self.assertGreaterEqual(len(trimmed), int(1.5 * sr))


class IsolatorAppIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        package = root / "_voiceprint_iso_test_server"
        package.mkdir()
        for src in (Path(__file__).resolve().parents[1] / "server").glob("*.py"):
            shutil.copyfile(src, package / src.name)
        with patch.object(sys, "path", [str(root), *sys.path]), patch.dict(os.environ, clear=True):
            from _voiceprint_iso_test_server import app

        for name in list(sys.modules):
            if name == package.name or name.startswith(package.name + "."):
                cls.addClassCleanup(sys.modules.pop, name, None)
        cls.addClassCleanup(app.ASR_POOL.shutdown)
        cls.addClassCleanup(app.IO_POOL.shutdown)
        cls.app = app

    def setUp(self):
        app = self.app
        post = patch.object(requests.Session, "post", side_effect=AssertionError("Unexpected POST"))
        self.http = post.start()
        self.addCleanup(post.stop)
        app.everos = app.EverOS("https://test.invalid", "key", "/api/v2", "app", "project")
        app.CFG.update(
            room_id="room", session_mode="per_user", asr_on=True, keep_last_audio=False,
            isolation="off", isolation_precision="int8", isolation_threads=1,
        )
        self.voice, self.asr = Mock(), Mock()
        app.MODELS.update(vp=self.voice, asr=self.asr, iso=None, iso_error=None, loading=False)
        app.reset()

    def tearDown(self):
        self.assertFalse(self.app.BINDING)
        self.assertFalse(self.app.IN_FLIGHT)

    def test_target_mode_persists_3s_ref_isolates_short_clip_and_cleans_on_delete(self):
        app = self.app
        fake_iso = Mock()
        fake_iso.isolate.side_effect = lambda wav, sample=None: (
            wav.copy(), {"applied": True, "target": sample is not None, "precision": "int8", "ms": 42}
        )
        app.CFG["isolation"] = "target"
        app.MODELS["iso"] = fake_iso

        self.voice.embed.return_value = np.array([1.0, 0.0], dtype=np.float32)
        state = app.enroll(make_wav(4.0), "maya", "Maya")
        self.assertEqual(state["status"]["isolation"]["mode"], "target")
        self.assertTrue(state["status"]["isolation"]["ready"])
        self.assertIsNotNone(isolator.load_reference(app.REFS_DIR, "maya"))

        # Short 1.5s clip (< 3s) still gets isolated using Maya's 3s enrollment sample!
        self.asr.transcribe.return_value = "还记得我的驾驶设置吗？"
        self.http.side_effect = [ack()]
        res = app.utterance(make_wav(1.5), "remember", speaker_id="maya")
        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["isolation"]["mode"], "target")
        self.assertEqual(res["isolation"]["target_speaker_id"], "maya")
        self.assertTrue(res["isolation"]["target"])
        _, kwargs = fake_iso.isolate.call_args
        self.assertEqual(len(kwargs["sample"]), isolator.MIN_SAMPLES)

        # Deleting speaker removes stored reference WAV
        app.delete_speaker(app.DeleteIn(user_id="maya"))
        self.assertIsNone(isolator.load_reference(app.REFS_DIR, "maya"))

    def test_multi_mode_fast_paths_clean_audio_and_separates_overlapping_speakers(self):
        app = self.app
        fake_iso = Mock()
        app.CFG["isolation"] = "multi"
        app.MODELS["iso"] = fake_iso

        # Enroll two distinct speakers with orthogonal embeddings
        self.voice.embed.return_value = np.array([1.0, 0.0], dtype=np.float32)
        app.enroll(make_wav(4.0, freq=300.0), "001", "林月")
        self.voice.embed.return_value = np.array([0.0, 1.0], dtype=np.float32)
        app.enroll(make_wav(4.0, freq=500.0), "002", "周言")

        # 1. Clean single-speaker turn takes fast path (never calls isolator!)
        self.voice.embed.return_value = np.array([1.0, 0.0], dtype=np.float32)
        self.asr.transcribe.return_value = "单人干净发言"
        self.http.side_effect = [ack()]
        clean_res = app.utterance(make_wav(3.0), "remember")
        self.assertEqual(clean_res["status"], "ok")
        self.assertEqual(clean_res["match"]["speaker_id"], "001")
        fake_iso.separate_many.assert_not_called()

        # 2. Ambiguous 0 dB overlapping recording triggers multi-speaker separation -> writes BOTH!
        maya_track = np.full(int(2.0 * 16000), 0.25, dtype=np.float32)
        jules_track = np.full(int(2.0 * 16000), -0.25, dtype=np.float32)
        fake_iso.separate_many.return_value = {
            "001": (maya_track, {"applied": True, "target": True, "ms": 38}),
            "002": (jules_track, {"applied": True, "target": True, "ms": 39}),
        }

        def embed_by_track(seg):
            mean_val = float(np.mean(seg))
            if mean_val > 0.1:
                return np.array([0.98, 0.19], dtype=np.float32)  # Maya clean
            if mean_val < -0.1:
                return np.array([0.10, 0.99], dtype=np.float32)  # Jules clean
            return np.array([0.707, 0.707], dtype=np.float32)    # Raw overlap -> ambiguous!

        def asr_by_track(audio):
            mean_val = float(np.mean(audio))
            if mean_val > 0.1:
                return "我负责跟进安卓崩溃率低于0.5%"
            if mean_val < -0.1:
                return "我负责跟进安卓十四覆盖升级闪退"
            return "混音乱码"

        self.voice.embed.side_effect = embed_by_track
        self.asr.transcribe.side_effect = asr_by_track
        self.http.side_effect = [ack(), ack()]

        overlap_res = app.utterance(make_wav(4.0, freq=440.0), "remember")
        self.assertEqual(overlap_res["status"], "ok")
        self.assertTrue(overlap_res["isolation"]["separated"])
        self.assertEqual(overlap_res["isolation"]["track_count"], 2)
        tracks = {tr["speaker_id"]: tr for tr in overlap_res["isolation"]["tracks"]}
        self.assertEqual(tracks["001"]["text"], "我负责跟进安卓崩溃率低于0.5%")
        self.assertEqual(tracks["002"]["text"], "我负责跟进安卓十四覆盖升级闪退")
        self.assertEqual(self.http.call_count, 3)  # 1 clean + 2 separated EverOS writes

        # Verify each separated speaker wrote ONLY to their own session/sender_id
        senders = [call.kwargs["json"]["messages"][0]["sender_id"] for call in self.http.call_args_list[-2:]]
        self.assertEqual(set(senders), {"001", "002"})

        # Reset wipes all stored reference clips
        app.reset()
        self.assertIsNone(isolator.load_reference(app.REFS_DIR, "001"))
        self.assertIsNone(isolator.load_reference(app.REFS_DIR, "002"))

    def test_multi_mode_ask_answers_isolated_speaker(self):
        app = self.app
        fake_iso = Mock()
        app.CFG["isolation"] = "multi"
        app.MODELS["iso"] = fake_iso

        self.voice.embed.return_value = np.array([1.0, 0.0], dtype=np.float32)
        app.enroll(make_wav(4.0), "001", "林月")
        self.voice.embed.return_value = np.array([0.0, 1.0], dtype=np.float32)
        app.enroll(make_wav(4.0), "002", "周言")

        maya_track = np.full(int(2.0 * 16000), 0.3, dtype=np.float32)
        fake_iso.separate_many.return_value = {
            "001": (maya_track, {"applied": True, "target": True, "ms": 30}),
            # Speaker 002 wasn't speaking -> returns silence
            "002": (np.zeros(int(2.0 * 16000), dtype=np.float32), {"applied": True, "target": True, "ms": 30}),
        }
        self.voice.embed.side_effect = lambda seg: (
            np.array([0.99, 0.14], dtype=np.float32) if float(np.mean(seg)) > 0.1
            else np.array([0.707, 0.707], dtype=np.float32)
        )
        self.asr.transcribe.side_effect = lambda wav: "还记得我的驾驶设置吗？" if float(np.mean(wav)) > 0.1 else "混音"
        self.http.side_effect = [Mock(
            spec=requests.Response, status_code=200,
            json=Mock(return_value={"data": {"episodes": [{"user_id": "001", "summary": "空调 21 度"}], "profiles": []}}),
        )]

        res = app.utterance(make_wav(2.0), "ask")
        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["match"]["speaker_id"], "001")
        self.assertEqual(res["isolation"]["mode"], "multi")
        self.assertEqual(res["hits"]["episodes"][0]["summary"], "空调 21 度")


if __name__ == "__main__":
    unittest.main()
