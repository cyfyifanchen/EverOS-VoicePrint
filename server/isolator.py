"""Optional VoxLock target-speaker voice isolation for EverOS Voiceprint.

Wraps `voxlock` (Apache-2.0, CPU ONNX, 24 ms algorithmic latency) behind an
optional feature flag (`VOICE_ISOLATION=off|auto|target|multi`). When `voxlock`
is not installed or isolation is off, EverOS Voiceprint runs unchanged.
"""
from __future__ import annotations

import hashlib
import threading
import time
from pathlib import Path
from typing import Mapping

import numpy as np
import soundfile as sf

SR = 16000
SAMPLE_SECONDS = 3.0
MIN_SAMPLES = int(SAMPLE_SECONDS * SR)
MODES = ("off", "auto", "target", "multi")
PRECISIONS = ("int8", "int8-full", "fp16", "fp32")
DEFAULT_PRECISION = "int8"


def normalize_mode(raw: str | None) -> str:
    mode = (raw or "off").strip().lower()
    return mode if mode in MODES else "off"


def normalize_precision(raw: str | None) -> str:
    prec = (raw or DEFAULT_PRECISION).strip().lower()
    return prec if prec in PRECISIONS else DEFAULT_PRECISION


def ref_filename(user_id: str) -> str:
    """Hash arbitrary user IDs so stored reference clips can never traverse paths."""
    digest = hashlib.sha256(user_id.encode("utf-8")).hexdigest()[:24]
    return f"ref_{digest}.wav"


def fit_reference(wav: np.ndarray, seconds: float = SAMPLE_SECONDS) -> np.ndarray | None:
    """Return the loudest `seconds` window from 16 kHz mono float32 speech."""
    samples = np.ascontiguousarray(wav, dtype=np.float32).ravel()
    target = int(seconds * SR)
    if len(samples) < target:
        return None
    if len(samples) == target:
        return samples.copy()
    # Select the highest-energy 3 s window within the first 30 s (matching VoxLock).
    seg = samples[: min(len(samples), 30 * SR)]
    hop = 160
    n_frames = len(seg) // hop
    win_frames = target // hop
    if n_frames <= win_frames:
        return seg[:target].copy()
    energy = (seg[: n_frames * hop].reshape(n_frames, hop) ** 2).mean(axis=1)
    best = int(np.convolve(energy, np.ones(win_frames, dtype=np.float32), mode="valid").argmax())
    start = best * hop
    return seg[start : start + target].copy()


def trim_quiet_edges(wav: np.ndarray, pad_ms: int = 120) -> np.ndarray:
    """Trim low-energy leading/trailing bleed after target-speaker extraction."""
    samples = np.ascontiguousarray(wav, dtype=np.float32).ravel()
    frame = 320  # 20 ms
    n = len(samples) // frame
    if n < 4:
        return samples
    rms = np.sqrt(np.mean(samples[: n * frame].reshape(n, frame) ** 2, axis=1))
    peak = float(rms.max())
    if peak < 1e-4:
        return samples
    # Suppress quiet post-speech residual bleed below 12% of the isolated speaker's peak.
    thresh = max(0.008, peak * 0.12)
    active = np.flatnonzero(rms >= thresh)
    if not active.size:
        return samples
    pad = max(1, pad_ms // 20)
    start = max(0, int(active[0]) - pad) * frame
    end = min(len(samples), (int(active[-1]) + 1 + pad) * frame)
    return samples[start:end].copy()


def save_reference(refs_dir: Path, user_id: str, wav: np.ndarray) -> Path | None:
    """Persist a 3 s 16 kHz PCM reference clip for target-speaker isolation."""
    clip = fit_reference(wav)
    if clip is None:
        return None
    refs_dir.mkdir(parents=True, exist_ok=True)
    path = refs_dir / ref_filename(user_id)
    sf.write(path, clip, SR, subtype="PCM_16")
    return path


def load_reference(refs_dir: Path, user_id: str) -> np.ndarray | None:
    path = refs_dir / ref_filename(user_id)
    if not path.is_file():
        return None
    try:
        wav, sr = sf.read(path, dtype="float32", always_2d=False)
    except (OSError, RuntimeError, ValueError):
        return None
    if sr != SR or len(wav) < MIN_SAMPLES:
        return None
    return np.ascontiguousarray(wav[:MIN_SAMPLES], dtype=np.float32)


def delete_reference(refs_dir: Path, user_id: str) -> None:
    path = refs_dir / ref_filename(user_id)
    try:
        path.unlink(missing_ok=True)
    except OSError:
        pass


def clear_references(refs_dir: Path) -> None:
    if not refs_dir.is_dir():
        return
    for item in refs_dir.glob("ref_*.wav"):
        try:
            item.unlink(missing_ok=True)
        except OSError:
            pass


class VoiceIsolator:
    """Thread-safe VoxLock ONNX voice isolator (auto, target, and multi-speaker separation)."""

    def __init__(self, precision: str = DEFAULT_PRECISION, threads: int = 1, model_dir: str | None = None):
        try:
            import voxlock
        except ImportError as exc:
            raise RuntimeError(
                "VoxLock is not installed. Run `pip install -r requirements-voxlock.txt` "
                "(or `pip install voxlock`) to enable VOICE_ISOLATION."
            ) from exc

        self.precision = normalize_precision(precision)
        self.threads = max(1, int(threads))
        self._lock = threading.Lock()
        self._engine = voxlock.VoxLock(
            model_dir=model_dir or None,
            precision=self.precision,
            threads=self.threads,
        )

    def isolate(self, wav: np.ndarray, sample: np.ndarray | None = None) -> tuple[np.ndarray, dict]:
        """Isolate either the primary foreground speaker (sample=None) or a target speaker."""
        audio = np.ascontiguousarray(wav, dtype=np.float32).ravel()
        ref = fit_reference(sample) if sample is not None else None
        if ref is None and len(audio) < MIN_SAMPLES:
            return audio.copy(), {"applied": False, "reason": "clip_under_3s", "ms": 0}
        started = time.perf_counter()
        with self._lock:
            cleaned = self._engine.isolate(audio, sample=ref)
        cleaned = np.ascontiguousarray(cleaned, dtype=np.float32)
        if ref is not None:
            cleaned = trim_quiet_edges(cleaned)
        elapsed_ms = int(round((time.perf_counter() - started) * 1000))
        return cleaned, {
            "applied": True,
            "target": ref is not None,
            "precision": self.precision,
            "ms": elapsed_ms,
        }

    def separate_many(self, wav: np.ndarray, refs: Mapping[str, np.ndarray]) -> dict[str, tuple[np.ndarray, dict]]:
        """Run target-speaker isolation per enrolled reference on one overlapping recording."""
        tracks: dict[str, tuple[np.ndarray, dict]] = {}
        for uid, ref in refs.items():
            cleaned, meta = self.isolate(wav, sample=ref)
            if meta.get("applied"):
                tracks[uid] = (cleaned, meta)
        return tracks
