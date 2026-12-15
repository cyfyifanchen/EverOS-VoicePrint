[EverOS VoicePrint](../README.zh-CN.md) &nbsp; / &nbsp; **运行与开发** &nbsp;·&nbsp; [English](guide.md)

# 运行与开发

[安装与启动](#安装与启动) · [配置](#配置) · [临时档案](#临时档案) · [本地接口](#本地接口) · [测试](#测试) · [常见问题](#常见问题) · [上游项目与许可](#上游项目与许可)

## 安装与启动

在项目根目录按[快速开始](../README.zh-CN.md#快速开始)运行。默认使用 CPU 推理。参考环境为 Apple 芯片的 Mac 和 Python 3.11。Linux 和 Windows 启动脚本会优先从 PyTorch 的 CPU 软件源安装。其他平台需要有相互兼容的 PyTorch 和 TorchAudio 安装包。

1. 安装 Git、带 `venv` 和 pip 的 Python、最新版 Chrome 或 Edge。部分 Linux 发行版需要单独安装 `python3-venv` 和 `libsndfile1`。
2. 运行 `./run.sh` 或 `.\run.bat`。脚本会创建项目专用的虚拟环境，再运行 [bootstrap.py](../bootstrap.py)。依赖清单改变后会重新安装。仅当 `.env` 不存在时，脚本才从[模板](../.env.example)生成配置。
3. 首次启动会从 GitHub 获取固定版本的 3D-Speaker 源码。如果已有兼容的代码，可以先将 `.env.example` 复制为 `.env`，再把 `SPEAKER_REPO` 设为已有目录。启动脚本会保留已有代码。
4. 本地服务地址为 [127.0.0.1:8765](http://127.0.0.1:8765)。页面打开时模型可能还在加载。ModelScope 会先找本地缓存，再下载缺少的权重。请为模型和 Python 依赖预留数 GB 空间。
5. 修改 `.env` 后，按 `Ctrl+C` 停止服务，重新启动并刷新浏览器。macOS 上也可以使用[重启服务.command](../重启服务.command) 重启当前目录的服务。

## 配置

设置来自系统环境变量和 `.env`，已存在的环境变量优先。只想在本机使用时，保留默认云端地址并将密钥留空。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `EVEROS_BASE_URL` | `https://api.evermind.ai` | 文字和记忆请求的目标地址 |
| `EVEROS_API_KEY` | 空 | 填写后启用 [EverOS Cloud](https://everos.evermind.ai) |
| `EVEROS_API_PREFIX` | `/api/v2` | 记忆接口的路径前缀 |
| `EVEROS_APP_ID` / `EVEROS_PROJECT_ID` | `voiceprint_poc` / `default` | 每次请求携带的应用和项目 ID |
| `SESSION_MODE` | `per_user` | 会话 ID 为 `<房间>__<用户 ID>`。实验性的 `shared` 让所有人共用房间会话 |
| `ROOM_ID` | `room_YYYYMMDD` | 启动时生成。可以指定不同名字区分多次演示 |
| `MATCH_THRESHOLD` | `0.45` | 最低余弦相似度。页面上拖动阈值只影响当前服务，重启后恢复配置值 |
| `NEW_SPEAKER_BELOW` | `0.30` | 在记住模式下，最高分低于此值才可能为新声音建档 |
| `NEW_SPEAKER_MIN_SECONDS` | `2.0` | 自动建档所需的最短录音时长，单位为秒，已裁去首尾静音 |
| `MIN_SECONDS` | `1.0` | 单句裁去首尾静音后所需的最短时长，单位为秒 |
| `ASR` / `ASR_MODEL` | `on` / `paraformer-zh` | 设为 `ASR=off` 可单独测试声纹匹配。没有转写文字时无法通过语音写入或检索记忆 |
| `SPEAKER_REPO` | `./3D-Speaker` | 3D-Speaker 源码目录 |
| `SV_MODEL_ID` | [CAM++ 中文模型](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) | 可选模型见 [voiceprint.py](../server/voiceprint.py)。更换模型后请使用新的档案库重新登记 |
| `KEEP_LAST_AUDIO` | `off` | 调试时设为 `on`，会把最近处理的一句保存到 `data/last_utterance.wav` |

**自定义服务地址**　改用非默认的自托管服务时，即使密钥为空也可能发出请求。请确认目标服务可信，且支持[客户端](../server/everos.py)使用的 v2 JSON 协议，包括 `/memory/add`、`/memory/flush`、`/memory/get`、`/memory/search` 和清理临时档案所需的 `/memory/delete`。这些接口都使用 POST。接入前先核对服务版本，也可以参阅 [Cloud SDK 示例](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/quickstart.md)。

### 数据保存与删除

- **本机**　`data/registry.json` 保存名字、用户 ID、声纹向量、转写原文（含提问）、会话 ID 和写入状态。请求面板和 `/api/state` 也可能包含个人信息。此服务没有授权校验，请只绑定本机回环地址。
- **EverOS**　记住模式发送带时间戳的文字、说话人的 ID 和名字。提问模式发送问题和用户 ID。两者都包含应用和项目 ID。页面展示返回的事件记忆和用户画像。访问权限需要由后端校验，分开会话本身无法提供权限隔离。
- **删除**　**移除** 会删除一个本地档案及其记录，**清空** 会重置本地档案库。调试录音请另行删除。云端数据需要通过相应 EverOS 服务的数据管理功能处理。手动管理本地文件前先停止服务。模型缓存独立于档案库。

## 临时档案

在记住模式下，一个足够长、与现有声纹差异明显的新声音可以获得 `spk_…` 格式的临时 ID。接入 EverOS 后，系统可能直接用临时 ID 写入原话。提问模式遇到陌生人时会跳过检索。

点 **认领**，即可给临时档案绑定正式 ID。如果该 ID 已存在，两份档案会合并，请先确认它们属于同一个人。在线认领时，系统会按顺序复制记住模式下的原话，包括此前没发出的本地记录，然后保存合并后的档案。若旧 ID 曾写入云端，系统还会请求删除旧 ID 的云端数据。请单独核对清理结果。

中断后，点 **继续认领** 从上次已确认的位置接着迁移。若消息已写入但回执丢失，重试时可能产生重复记录。离线认领仅适用于没有云端记录、也没有进行中迁移的本地临时档案。

## 本地接口

服务启动后可打开[交互式接口文档](http://127.0.0.1:8765/docs)。接口直接操作正在运行的档案库，请使用虚构数据或经过授权的录音。

| 路径 | 输入与行为 |
| --- | --- |
| `GET /api/state` | 模型状态、档案、本地记录和配置 |
| `POST /api/enroll` | 表单文件 `audio`、`user_id` 和可选 `name`。重复登记同一 ID 会更新声纹向量 |
| `POST /api/identify` | 表单文件 `audio`。只预览匹配结果，不转写或更新档案 |
| `POST /api/utterance` | 表单文件 `audio` 和模式 `mode`，可选 `remember` 或 `ask` |
| `POST /api/config` | JSON 字段 `threshold` 可修改运行中的识别阈值 |
| `POST /api/bind` | JSON 字段 `guest_id`、`user_id` 和可选 `name`，用于认领或合并档案 |
| `POST /api/flush` | 为记录过的会话请求提取记忆 |
| `GET /api/memories?user_id=001` | 获取指定用户的事件记忆和画像 |
| `POST /api/speaker/delete` | JSON 字段 `user_id` 指定要移除的本地档案及其记录 |
| `POST /api/reset` | 清空本地档案库 |

不用麦克风也能测试。把下面两个文件名换成同一人单独说话的两段不同录音。保持默认云端地址且密钥为空，可以预览将要发出的写入请求。

```bash
curl -F 'user_id=001' -F 'name=Lin Yue' -F 'audio=@enroll.wav' http://127.0.0.1:8765/api/enroll
curl -F 'mode=remember' -F 'audio=@turn.wav' http://127.0.0.1:8765/api/utterance
```

## 测试

可以在全新的 Python 3.11 虚拟环境中运行这些命令，无需模型、麦克风或密钥。如果已经运行过启动脚本，直接用它创建的 Python 环境执行第二行即可。

```bash
python -m pip install -r requirements-test.txt
python -m unittest discover -s tests -v
```

[测试套件](../tests/test_voiceprint.py)在临时目录里单独创建档案库，使用生成的音频、预设声纹向量和模拟的 EverOS 响应，覆盖用户归属、低置信度处理、写入回执、中断恢复和音频处理。这些测试不衡量模型识别准确率。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 安装中断 | 检查 Python 架构、pip 输出和网络。确认可以访问 PyPI、GitHub、ModelScope，按需检查 PyTorch CPU 软件源。修复后重新启动 |
| 声纹或转写始终未就绪 | 检查终端启动日志和 `/api/state` 里的 `status`。可以设 `ASR=off` 单独测试声纹 |
| 麦克风没有输入 | 直接打开本地地址，检查系统和浏览器的麦克风权限及输入设备。也可以先上传 WAV |
| 上传被拒绝 | 使用 20 MiB 以内、不超过 120 秒的 WAV 文件。支持 8–192 kHz、最多八声道，解码后的采样总量也有限制。推荐 16 kHz 单声道短录音 |
| 经常提示再说一句 | 靠近麦克风，说长一点，换人时停顿一下。默认最高分达到 0.30 但未满 0.45 时会暂缓判断。命中时还要领先第二名至少 0.08。分数表示余弦相似度 |
| 认错人 | 避免同时说话。在实际使用的房间重新登记，先用熟人和陌生人的多段样本比较分数，再调阈值。提高阈值会拒绝更多较弱的匹配 |
| 本地有原话，提问却查不到 | 先看最近一次请求。接口返回 `sent: false` 表示没有发出请求。返回 `accumulated` 时可能仍需提取。点 **提取记忆**，稍等后再点 **刷新**，并检查应用、项目和用户 ID |

## 上游项目与许可

本仓库的[MIT 许可](../LICENSE)适用于项目原创部分。启动脚本单独获取上游代码和模型权重。

| 来源 | 用途 | 许可 |
| --- | --- | --- |
| [固定版本的 3D-Speaker](https://github.com/modelscope/3D-Speaker/tree/065629c313eaf1a01c65c640c46d77e61e9607b4) | CAM++ 网络结构和特征提取参考 | [Apache-2.0](https://github.com/modelscope/3D-Speaker/blob/065629c313eaf1a01c65c640c46d77e61e9607b4/LICENSE) |
| [FunASR](https://github.com/modelscope/FunASR) | 语音识别工具包 | [MIT](https://github.com/modelscope/FunASR/blob/main/LICENSE) |
| [EverOS](https://github.com/EverMind-AI/EverOS) | 记忆平台 | 开源项目使用 [Apache-2.0](https://github.com/EverMind-AI/EverOS/blob/main/LICENSE)，托管服务另有条款 |

部署或重新分发权重前，请逐一核对模型卡。默认使用 [CAM++](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) 和 [SeACo-Paraformer](https://modelscope.cn/models/iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch)，并在可用时加载 [FSMN-VAD](https://modelscope.cn/models/iic/speech_fsmn_vad_zh-cn-16k-common-pytorch) 和 [CT-Transformer 标点模型](https://modelscope.cn/models/iic/punc_ct-transformer_cn-en-common-vocab471067-large)。
