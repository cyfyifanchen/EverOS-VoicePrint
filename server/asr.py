"""Transcribe speech locally with FunASR alongside 3D-Speaker voice matching."""
import logging
import os
import tempfile

import numpy as np
import soundfile as sf

log = logging.getLogger(__name__)

DEFAULT_MODEL = "paraformer-en"

# Map FunASR aliases to ModelScope model IDs.
NAMES = {
    "paraformer-en": "iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020",
    "paraformer-zh": "iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch",
    "ct-punc": "iic/punc_ct-transformer_cn-en-common-vocab471067-large",
    "fsmn-vad": "iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
}


def fetch(model_id: str, revision=None) -> str:
    """Use cached weights when available so startup can succeed offline."""
    from modelscope.hub.snapshot_download import snapshot_download

    kw = {"revision": revision} if revision else {}
    try:
        return snapshot_download(model_id, local_files_only=True, **kw)
    except Exception:
        return snapshot_download(model_id, **kw)


class ASR:
    def __init__(self, model: str = DEFAULT_MODEL):
        from funasr import AutoModel

        kw = {"model": fetch(NAMES.get(model, model)), "disable_update": True}
        self.missing_optional = []
        # Transcription still works without punctuation or voice activity detection.
        for key, name in (("punc_model", "ct-punc"), ("vad_model", "fsmn-vad")):
            try:
                kw[key] = fetch(NAMES[name])
            except Exception as err:
                self.missing_optional.append(name)
                log.warning("Optional ASR component %s unavailable; continuing without it: %s", name, err)
        self.model = AutoModel(**kw)

    def transcribe(self, wav: np.ndarray) -> str:
        # Pass 16 kHz float32 samples directly. Older backends may require a temporary WAV file.
        try:
            res = self.model.generate(input=np.ascontiguousarray(wav, dtype=np.float32))
        except (TypeError, ValueError, AttributeError):
            fd, path = tempfile.mkstemp(suffix=".wav")
            os.close(fd)
            try:
                sf.write(path, wav, 16000, subtype="PCM_16")
                res = self.model.generate(input=path)
            finally:
                if os.path.exists(path):
                    os.unlink(path)
        if not res:
            return ""
        return (res[0].get("text") or "").strip()
