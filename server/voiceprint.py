"""声纹：用 3D-Speaker 的 CAM++ 模型把一段语音变成一个向量。

模型结构来自 3D-Speaker 仓库（speakerlab.models.campplus），权重从 ModelScope 下载。
特征提取和 speakerlab/bin/infer_sv.py 保持一致：80 维 FBank，做均值归一。
"""
import sys
from pathlib import Path

import numpy as np

# model_id -> (revision, 权重文件名, embedding 维度)，取自 3D-Speaker 的 infer_sv.py
SUPPORTED = {
    "iic/speech_campplus_sv_zh-cn_16k-common": ("v1.0.0", "campplus_cn_common.bin", 192),
    "iic/speech_campplus_sv_zh_en_16k-common_advanced": ("v1.0.0", "campplus_cn_en_common.pt", 192),
}


def speech_region(wav: np.ndarray):
    """用 20 ms 帧能量估计有效时长，声纹两端保留 120 ms，保留句中停顿。"""
    frame_len = 320
    n_frames = len(wav) // frame_len
    if not n_frames:
        return wav[:0], 0.0
    frames = wav[:n_frames * frame_len].reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(frames * frames, axis=1))
    noise = float(np.percentile(rms, 15))
    threshold = max(0.008, min(float(rms.max()) * 0.35, noise * 2.5))
    active = np.flatnonzero(rms >= threshold)
    if not active.size:
        return wav[:0], 0.0
    start = max(0, int(active[0]) - 6) * frame_len
    end = (int(active[-1]) + 1 + 6) * frame_len
    return wav[start:end], active.size * 0.02


class Voiceprint:
    def __init__(self, repo_dir: str, model_id: str):
        if model_id not in SUPPORTED:
            raise ValueError(f"暂不支持的声纹模型 {model_id}，可选：{list(SUPPORTED)}")
        repo = Path(repo_dir).resolve()
        if not (repo / "speakerlab").is_dir():
            raise FileNotFoundError(
                f"没找到 3D-Speaker 代码：{repo}。先运行 git clone https://github.com/modelscope/3D-Speaker.git"
            )
        if str(repo) not in sys.path:
            sys.path.insert(0, str(repo))
        import torch
        import torchaudio.compliance.kaldi as Kaldi
        from speakerlab.models.campplus.DTDNN import CAMPPlus
        from .asr import fetch

        self._torch = torch
        self._kaldi = Kaldi
        revision, weight_name, dim = SUPPORTED[model_id]
        cache_dir = Path(fetch(model_id, revision))
        try:
            state = torch.load(cache_dir / weight_name, map_location="cpu", weights_only=True)
        except TypeError:
            state = torch.load(cache_dir / weight_name, map_location="cpu")
        self.model = CAMPPlus(feat_dim=80, embedding_size=dim)
        self.model.load_state_dict(state)
        self.model.eval()
        self.model_id = model_id
        self.dim = dim

    def embed(self, wav: np.ndarray) -> np.ndarray:
        """wav：16k 单声道 float32，范围 [-1, 1]。返回归一化后的向量。"""
        torch = self._torch
        with torch.no_grad():
            x = torch.from_numpy(wav).unsqueeze(0)
            feat = self._kaldi.fbank(x, num_mel_bins=80, sample_frequency=16000, dither=0)
            feat = feat - feat.mean(0, keepdim=True)
            emb = self.model(feat.unsqueeze(0)).squeeze(0).numpy().astype(np.float32)
        return emb / (np.linalg.norm(emb) + 1e-9)
