"""转写：3D-Speaker 不做语音转文字，这里用同一生态的 FunASR。"""
import os
import tempfile

import numpy as np
import soundfile as sf

# FunASR 的短名对应的 ModelScope 模型
NAMES = {
    "paraformer-zh": "iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch",
    "ct-punc": "iic/punc_ct-transformer_cn-en-common-vocab471067-large",
    "fsmn-vad": "iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
}


def fetch(model_id: str, revision=None) -> str:
    """模型已经下载过就直接用本机的，不联网检查；断网或者被限流时也能启动。"""
    from modelscope.hub.snapshot_download import snapshot_download

    kw = {"revision": revision} if revision else {}
    try:
        return snapshot_download(model_id, local_files_only=True, **kw)
    except Exception:
        return snapshot_download(model_id, **kw)


class ASR:
    def __init__(self, model: str = "paraformer-zh"):
        from funasr import AutoModel

        kw = {"model": fetch(NAMES.get(model, model)), "disable_update": True}
        # 标点和人声检测拿不到也不影响转写：没有标点，或者杂音可能被转成乱字
        for key, name in (("punc_model", "ct-punc"), ("vad_model", "fsmn-vad")):
            try:
                kw[key] = fetch(NAMES[name])
            except Exception:
                pass
        self.model = AutoModel(**kw)

    def transcribe(self, wav: np.ndarray) -> str:
        # FunASR 原生支持直接传 16kHz float32 数组，避免频繁写临时 WAV；不支持时自动回退文件方式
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
