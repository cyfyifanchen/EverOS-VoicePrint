<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/title-dark.svg">
    <img src="docs/media/title-light.svg" alt="EverOS VoicePrint" width="424">
  </picture>
</p>

<p align="center">
  <strong>一个麦克风，记住每个人的喜好。</strong><br>
  声纹在本机匹配到用户 ID，EverOS 按这个 ID 保存对话、找回记忆。
</p>

<p align="center">
  <a href="#快速开始">快速开始</a> &nbsp;·&nbsp;
  <a href="#一起点杯咖啡">演示</a> &nbsp;·&nbsp;
  <a href="#工作原理">工作原理</a> &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/voice-memory-zh.png">
    <img src="docs/media/voice-memory-zh.gif" width="896" alt="三个人分别说出饮品偏好。林月和周言先后问我平时喝什么，001 找回无糖冰美式，002 找回多加奶的热拿铁。">
  </picture>
</p>

<p align="center">
  <em>模拟对话</em> &nbsp;·&nbsp;
  <a href="docs/media/voice-memory-zh.png">高清静帧</a> &nbsp;·&nbsp;
  <a href="docs/media/voice-memory-zh.mp4">高清短片</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">画廊</a>
</p>

**「我平时喝什么？」** 林月问，找回的是她爱喝的无糖冰美式。周言问同一句话，找回的是他喜欢的热拿铁，还要多加奶。两个人都不用先报名字。

VoicePrint 是一个为多人共用麦克风设计的本地原型。它逐句识别说话人、转写语音，再用这个人的 ID 向 [EverOS](https://github.com/EverMind-AI/EverOS) 写入对话或检索记忆。动图里把偏好提炼成了简短的卡片，实际界面展示的是检索到的记忆片段。

<br>

## 快速开始

准备好 **Git**、带 `venv` 的 **Python 3.11**、**Chrome 或 Edge**，以及一个麦克风或 WAV 文件。界面为中文，默认转写模型适合普通话。

```bash
git clone https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

| 系统 | 启动命令 |
| --- | --- |
| macOS / Linux | `./run.sh` |
| Windows PowerShell | `.\run.bat` |

打开 [127.0.0.1:8765](http://127.0.0.1:8765)，等右上角的 **声纹** 和 **转写** 加载完成。启动脚本会创建 `.venv` 和 `.env`、安装依赖并获取固定版本的 3D-Speaker。首次启动还会从 ModelScope 下载约 **2 GB** 的模型文件，Python 依赖另计。

**不填密钥也能在本地认人、转写。** 保持默认配置时，右上角会显示 **EverOS 未连接**。展开 **EverOS 请求** 就能看到原本会发出的内容。只想看看粒子房间的效果，可以直接用支持 WebGL 的浏览器打开克隆目录中的 [examples/room.html](examples/room.html)。它使用模拟声纹，无需安装依赖。

<details>
<summary>选择 Python 版本或排查启动问题</summary>

如果系统默认的 Python 版本不同，可以在首次启动前手动创建环境。

- macOS / Linux 用 `python3.11 -m venv .venv`
- Windows 用 `py -3.11 -m venv .venv`

启动脚本会复用这个环境。按 `Ctrl+C` 结束服务，再运行原命令即可重启。模型下载、系统兼容性和麦克风权限详见[运行指南](docs/guide.zh-CN.md#安装与启动)。

</details>

<br>

## 一起点杯咖啡

录音前请先征得每位参与者同意。在专门的测试项目里给每个人分配不同的 ID。

### 1. 录入两三个人的声音

展开 **登记 / 上传音频**，填好 **名字** 和固定的 **EverOS user ID**。点 **录 8 秒**，让这个人单独朗读页面上的句子。也可以上传 WAV，录音至少 3 秒，其中有效声音至少 1.5 秒。其他人依次操作。

也可以直接用 **记住** 模式，让每个人先说几秒钟。系统会给符合条件的新声音创建临时档案，点 **认领** 即可绑定 ID。要合并到已有用户时，请先看[临时档案如何迁移](docs/guide.zh-CN.md#临时档案)。

### 2. 接入 EverOS

在 [EverOS Cloud](https://everos.evermind.ai) 创建 API 密钥。停止服务，编辑项目根目录自动生成的 `.env`，把下面的占位符替换为自己的密钥，然后重启。请勿把密钥提交到 Git。

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_KEY=your_api_key_here
EVEROS_API_PREFIX=/api/v2
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
```

根据你的账户设置填写应用和项目 ID。重启后刷新浏览器页面，等两个模型都加载完成。过去的本地对话不会自动补传。请重新说一遍要记住的内容。

### 3. 每个人说出自己的偏好

选 **记住**，点 **开始听** 并允许浏览器使用麦克风。大家轮流说话，每句话之间停顿一下。也可以用 **上传一句话的 WAV** 逐条提交录音。

| 说话人 | ID | 说出这句话 | 对应偏好 |
| --- | --- | --- | --- |
| 林月 | `001` | 我爱喝冰美式，不加糖。 | 冰美式，不加糖 |
| 周言 | `002` | 我喜欢热拿铁，多加奶。 | 热拿铁，多加奶 |
| 小满 | `003` | 我喜欢喝少冰的柠檬茶。 | 柠檬茶，少冰 |

看看房间里亮起的是谁，核对 **像谁** 下的匹配分数和 **记忆** 下的原话。**EverOS 请求** 只显示最近一次请求。每个人说完后先展开检查，确认 `/memory/add` 的 `sender_id` 和说话人一致，并且写入成功。

### 4. 让两个人问同一个问题

点 **提取记忆**。页面会在 5 秒后自动刷新。如果提取还在进行，稍等片刻再点 **刷新**。

切到 **提问**，让林月、周言先后问 **「我平时喝什么？」** 每次说完立刻查看请求，对比两次的 `user_id` 是否不同，再对照各自说过的话检查检索结果。演示结束后，点 **停止听** 释放麦克风。

<details>
<summary>查看使用示例数据的实际界面</summary>

![本地页面点亮了林月，显示她的声纹匹配分数，并把原话记到她的卡片里。](docs/media/desktop.png)

[手机布局](docs/media/mobile.png) · [五人轮流说话](docs/media/speakers.gif)

</details>

<br>

## 工作原理

浏览器根据停顿切分语句。本地服务用 [CAM++](server/voiceprint.py) 提取 192 维声纹向量并匹配已有档案，同时用 [FunASR](server/asr.py) 转写语音。[服务端](server/app.py) 把识别到的用户 ID 和文字组合起来，再调用 [EverOS 接口](server/everos.py)。

| 这句话 | 本地识别 | 发往 EverOS 的请求 |
| --- | --- | --- |
| 我爱喝冰美式。 | 林月 · `001` | `/memory/add`，`messages[0].sender_id = "001"` |
| 我平时喝什么？ | 林月 · `001` | `/memory/search`，`user_id = "001"` |
| 我平时喝什么？ | 周言 · `002` | `/memory/search`，`user_id = "002"` |

默认在同一个房间里为每个 ID 建立单独的会话。匹配结果有歧义时，会跳过写入、检索和声纹更新。多人抢话仍然可能导致误认，请尽量一句话只由一个人说。

**隐私与边界**　这个原型没有登录鉴权，请只在本机运行。声纹用来判断把话记到谁名下，不能用作身份凭证。本地档案保存声纹向量、ID 和转写文字。连接 EverOS 后，文字、ID 和相关元数据也会发给 EverOS，音频和声纹向量留在本机。**移除** 和 **清空** 只影响本地记录。

[设置与数据保留](docs/guide.zh-CN.md#配置) · [本地接口与测试](docs/guide.zh-CN.md#本地接口) · [常见问题](docs/guide.zh-CN.md#常见问题)

<br>

## 致谢

感谢**阿里巴巴语音研究团队**和开源社区，让说话人识别与语音转写都能在本机完成。

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) 提供说话人识别工具包。相关论文包括 [Yafeng Chen 等人的 *3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971) 和 [Hui Wang 等人的 *CAM++*（Interspeech 2023）](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html)。
- [FunASR](https://github.com/modelscope/FunASR) 提供普通话转写，详见 [Zhifu Gao 等人的 *FunASR*](https://arxiv.org/abs/2305.11013)。[ModelScope 魔搭社区](https://github.com/modelscope/modelscope) 提供[声纹模型](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common)和[转写模型](https://modelscope.cn/models/iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch)的下载。
- [EverMind 的 EverOS](https://github.com/EverMind-AI/EverOS) 负责记忆存储、提取和检索。本地服务基于 [PyTorch](https://github.com/pytorch/pytorch)、[TorchAudio](https://github.com/pytorch/audio) 和 [FastAPI](https://github.com/fastapi/fastapi)。

粒子房间的视觉灵感来自电影《超人：钢铁之躯》（2013）中的动态浮雕显示装置。[WebGL 场景](web/index.html) 由本项目独立实现。

## 许可

[MIT](LICENSE) © 2026 Elliot Chen。第三方代码、模型权重和托管服务分别适用其自身条款，详见[上游项目与许可](docs/guide.zh-CN.md#上游项目与许可)。
