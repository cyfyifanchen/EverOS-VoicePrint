# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["mlx-audio==0.6.12", "mlx==0.33.0", "soundfile==0.14.0", "numpy", "imageio-ffmpeg"]
# ///
"""Render the 27 public showcase clips on Apple Silicon with Qwen3-TTS 1.7B CustomVoice."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

import mlx.core as mx
from mlx_audio.tts.utils import load_model
import numpy as np
import soundfile as sf


MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit"
PREFIX = "showcase-v2"
ENROLL_TEXT = "今天开会之前，我先把手头的工作和下周的安排跟大家过一遍。"
CASES = {
    "release": (
        "上次会上，我负责跟进什么？",
        "我负责跟进安卓的崩溃率，连续二十四小时低于百分之零点五，再考虑扩大灰度。",
        "我负责跟进安卓十四的闪退，明早九点前对比全新安装和覆盖升级的结果。",
    ),
    "drive": (
        "还记得我的驾驶设置吗？",
        "记住我的驾驶设置，空调二十一度，打开座椅通风，导航避开高速。",
        "记住我的驾驶设置，空调二十三度，风量一档，导航优先走高速。",
    ),
    "glasses": (
        "我的车停在哪个车位？",
        "记住我的车位，地下二层，十八号，靠近东侧电梯。",
        "记住我的车位，地下三层，二十六号，靠近西侧电梯。",
    ),
    "pc": (
        "上次的评审文稿，我看到哪一页了？",
        "记住我的评审文稿，停在第六页，下次核对各个版本的崩溃率。",
        "记住我的评审文稿，停在第八页，下次确认回滚负责人。",
    ),
    "robot": (
        "我的样件应该放在哪个交接区？",
        "我的样件放在左侧交接区，给右边的检测仪留出空间。",
        "我的样件放在右侧交接区，方便直接装入测试夹具。",
    ),
}
SPEAKERS = {
    1: ("Serena", "自然亲切、语速适中，像同事日常对话一样，用标准普通话平静清晰地说话。", 316),
    2: ("Dylan", "清爽自然、语速适中，像年轻同事日常交流一样，用标准普通话平静清晰地说话。", 418),
    3: ("Uncle_Fu", "低沉温和、语速平稳，用标准普通话自然从容地提问。", 520),
}
SEED_OVERRIDES: dict[str, int] = {
    "showcase-v2-release-note-2.mp3": 420,
    "showcase-v2-drive-2.mp3": 419,
    "showcase-v2-glasses-3.mp3": 522,
    "showcase-v2-robot-2.mp3": 419,
}


def ffmpeg_bin() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def build_jobs() -> list[tuple[str, int, str]]:
    jobs: list[tuple[str, int, str]] = [
        (f"{PREFIX}-enroll-1.mp3", 1, ENROLL_TEXT),
        (f"{PREFIX}-enroll-2.mp3", 2, ENROLL_TEXT),
    ]
    for scene, (question, note1, note2) in CASES.items():
        for idx in (1, 2, 3):
            jobs.append((f"{PREFIX}-{scene}-{idx}.mp3", idx, question))
        jobs.append((f"{PREFIX}-{scene}-note-1.mp3", 1, note1))
        jobs.append((f"{PREFIX}-{scene}-note-2.mp3", 2, note2))
    return jobs


def render_one(model, ffmpeg: str, wav: Path, target: Path, speaker_idx: int, text: str, seed: int) -> float:
    speaker, instruct, _ = SPEAKERS[speaker_idx]
    mx.random.seed(seed)
    takes = list(model.generate_custom_voice(
        text=text, speaker=speaker, language="chinese", instruct=instruct,
        max_tokens=220, temperature=0.55, top_p=0.9,
    ))
    pcm = np.concatenate([np.asarray(take.audio).ravel() for take in takes])
    if not np.isfinite(pcm).all() or np.abs(pcm).max() < 0.001:
        raise ValueError(f"Invalid audio for {target}")
    sr = takes[0].sample_rate
    sf.write(wav, pcm, sr)
    subprocess.run([
        ffmpeg, "-v", "error", "-y", "-i", str(wav),
        "-af", "loudnorm=I=-17:TP=-2:LRA=7,adelay=50,apad=pad_dur=0.14",
        "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "96k", str(target),
    ], check=True)
    return len(pcm) / sr


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--model", default=MODEL, help="Local weights or Hugging Face model ID")
    parser.add_argument("--only", nargs="*", help="Optional subset of filenames to regenerate")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    only = set(args.only or [])
    ffmpeg = ffmpeg_bin()
    model = load_model(args.model)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "clip.wav"
        for filename, speaker_idx, text in build_jobs():
            if only and filename not in only:
                continue
            seed = SEED_OVERRIDES.get(filename, SPEAKERS[speaker_idx][2])
            target = args.output / filename
            sec = render_one(model, ffmpeg, wav, target, speaker_idx, text, seed)
            print(f"{filename} ({sec:.2f}s, seed={seed})", flush=True)


if __name__ == "__main__":
    main()
