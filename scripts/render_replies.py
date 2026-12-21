# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["mlx-audio==0.6.12", "mlx==0.33.0", "soundfile==0.14.0", "numpy"]
# ///
"""Render only the public response script on Apple Silicon. Requires Node and FFmpeg."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

import mlx.core as mx
from mlx_audio.tts.utils import load_model
import numpy as np
import soundfile as sf


ROOT = Path(__file__).resolve().parents[1]
MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit"
STYLE = {
    "zh": ("Serena", "chinese", "自然亲切、语速适中，像朋友聊天一样，用标准普通话平静地回答。"),
    "en": ("Aiden", "english", "A relaxed, clear, warm conversational voice. Use natural American English, "
           "like you're speaking to a close friend. No sales pitch."),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--model", default=MODEL, help="Local weights or Hugging Face model ID")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    lines = json.loads(subprocess.check_output(
        ["node", "-p", "JSON.stringify(require('./web/answer-voice.js').lines)"], cwd=ROOT
    ))
    model = load_model(args.model)
    english_seed = 192
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "reply.wav"
        for lang, key, _, text in lines:
            target = args.output / f"reply-v1-{lang}-{key}.mp3"
            speaker, language, style = STYLE[lang]
            mx.random.seed(316 if lang == "zh" else english_seed)
            if lang == "en":
                english_seed += 1
            takes = list(model.generate_custom_voice(
                text=text, speaker=speaker, language=language, instruct=style,
                max_tokens=170, temperature=0.65, top_p=0.9,
            ))
            pcm = np.concatenate([np.asarray(take.audio).ravel() for take in takes])
            if not np.isfinite(pcm).all() or np.abs(pcm).max() < 0.001:
                raise ValueError(f"Invalid audio for {target}")
            sf.write(wav, pcm, takes[0].sample_rate)
            subprocess.run([
                "ffmpeg", "-v", "error", "-y", "-i", wav,
                "-af", "loudnorm=I=-17:TP=-2:LRA=7,adelay=50,apad=pad_dur=0.14",
                "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "96k", target,
            ], check=True)
            print(target, flush=True)


if __name__ == "__main__":
    main()
