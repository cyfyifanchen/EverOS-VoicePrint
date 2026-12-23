<h1 align="center">EverOS Voiceprint</h1>

<p align="center">
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">
  <strong>一支麦克风，分清谁说了什么。</strong><br>
  在本地识别说话人，按用户 ID 从 EverOS 找回记忆，再用语音回答。
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/"><strong>在线体验 ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html"><strong>五大全屏场景 ↗</strong></a> &nbsp;·&nbsp;
  <a href="#快速开始">快速开始</a> &nbsp;·&nbsp;
  <a href="#即刻复用模块">即刻复用</a> &nbsp;·&nbsp;
  <a href="#一次发布交接">项目交接</a> &nbsp;·&nbsp;
  <a href="#数据流向">数据流向</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">演示集</a>
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-zh-v3.webp" width="960" alt="林月、周言、小满站在全屏光学粒子声场中，当前说话人亮起香槟金色光雾。">
  </a>
</p>

[**进入 3D 粒子语音房**](https://cyfyifanchen.github.io/EverOS-VoicePrint/) · [**五大全屏端侧场景**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html) · [发布交接单](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=zh) · [离线四设备](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html)

点击「三人轮问同一句」，看看林月、周言和小满各自喜欢喝什么。自动演示用合成录音的特征比对声纹，展示 [EverOS 运行记录](web/room-traces.json)。亲自录音和键盘输入的内容只保留在当前页面。可选转写可能把音频发送给浏览器的语音服务商。

预设回答由开源 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) 提前合成，中文用 Serena，英文用 Aiden。播放时只加载短音频。要朗读自己的文字，可点「本地合成」下载约 370 MB 的 [Kokoro 语音模型和运行库](docs/showcase.md#spoken-replies)。文字在浏览器里合成，无需 TTS 服务密钥。

## 五大全屏端侧记忆场景

在[五场景全屏体验](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html)里，每个硬件按真实世界的交互模态接入 EverOS，而强行套声纹的冗余步骤全部去掉：多人共用设备走声纹隔离，个人穿戴走第一视角视频关键帧，个人电脑走跨会话工作区上下文。按数字键 `1–5` 快速切场景，`Space` 播放，拖动 3D 画布自动淡化界面。

| 进入全屏场景 | 真实感知模态 | 演示路径与记忆闭环 |
| --- | --- | --- |
| [**01 声纹识别**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#release) | 多人共麦 · Voiceprint | 同问「上次会上我负责跟进什么」→ Maya 找回 Android 崩溃率，Jules 找回安装路径对比，未登记访客直接跳过检索 |
| [**02 智能座舱**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#drive) | 声纹 + 座舱状态 | 家人共用一辆车 → Maya 恢复 21 °C 座椅通风 + 景观避高速 HUD，Jules 恢复 23 °C 风量一档 + 高速优先 HUD |
| [**03 智能眼镜**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#glasses) | 第一视角视频 · 多模态 | 无需声纹或手动拍照 → 09:14 驶入地库，09:16 视觉 OCR 锁定 `B2·18` + 东侧电梯写入 EverOS，14:30 投射 3D 步行路线（支持上传本地 MP4/WebM/照片） |
| [**04 电脑**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#pc) | 屏幕文档 · 跨会话记忆 | 个人登录态无需声纹 → 昨日 18:40 停在第 6 页自动写入上下文，今日 09:30 重开直接拉出第 6 页焦点，支持直接点击 3D 幻灯片切换 |
| [**05 具身机械臂**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#robot) | 声纹 + 空间动作记忆 | 共用工作台听声辨人 → 切换 Maya/Jules 或点击工作台左右托盘，机械臂现场按 60fps IK 轨迹把样件放到左侧交接区或右侧夹具侧 |

打开左下角**查看检索依据**，核对写入时的 `sender_id`、提取状态、检索时的 `user_id` 和 EverOS 1.8.0 返回原文。点击右下角主按钮还可进入交互抽屉，自定义温度、导入第一视角视频/照片、切换幻灯片或演练机械臂落点（仅当前标签页生效，不上传任何服务器）。

| 体验入口 | 实际执行的操作 |
| --- | --- |
| [场景回放](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html) | 浏览器用合成录音的预提取特征计算声纹相似度。页面按匹配结果展示 EverOS 开源版 1.8.0 的[真实请求与响应](web/everos-traces.json)。录音脚本提供原话，提取时用原话作摘要。 |
| [亲自试试](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#studio) | 手选说话人或录入最多三人的声纹，确认文字后提交。GitHub Pages 在当前页面按人存取文字，刷新清空。可选的浏览器转写可能向其语音服务商发送音频。 |
| [本机实时体验](#快速开始) | 在同一界面向临时 EverOS 实例写入、提取和检索自定义内容。使用原文摘要和关键词检索，无需模型密钥。 |
| [完整语音房](#两个人的咖啡偏好) | 本地 CAM++ 识别和 FunASR 转写，配置 EverOS Cloud 或自托管服务后支持持久化记忆。 |

[如何复现回放记录](docs/showcase.md) · [交接单示例](examples/decision.md)

## 一次发布交接

**Android 新版本已经推给了 10% 的用户，要不要继续扩大灰度范围？** Jules 报告的崩溃率是 **0.7%**，团队规定崩溃率必须**连续 24 小时低于 0.5%**。Maya 决定暂停放量，由 Priya 接手排查。

<table>
<tr>
<td width="50%" valign="middle">

### 谁说了什么？

Maya、Jules 和 Priya 轮流说话，房间里对应的人像依次亮起。每段转写都带有发言人的 EverOS 用户 ID。

[用自己的会议试一试](docs/handoff.md#use-your-own-meeting)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.gif" width="100%" alt="三人轮流发言，灯光、用户 ID 和字幕随说话人切换。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 会后还能查到这个数字吗？

选中 Jules，从 **In session** 切到 **After extraction**。展开刚提取的情景记忆，就能查到他报告的崩溃率是 0.7%。

[查看各类记忆的来源](docs/handoff.md#where-the-evidence-comes-from)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.gif" width="100%" alt="对比 Jules 的待处理发言、提取后的事件摘要和崩溃率。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Priya 接手后先查什么？

Agent 上次发现，只有全新安装才会触发崩溃。引用知识库里的发布规则，把检查项、负责人和复查时间写进交接单，再导出 Markdown。

[查看交接单](examples/decision.md)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.gif" width="100%" alt="引用 Android 发布规则，确认 Priya 的复查任务并导出交接单。"></picture></a>
</td>
</tr>
</table>

首图和动图使用实际界面与虚构数据。示例展示了一种可能的记忆提取结果。

[在线体验交接演示 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html) · [体验说明](docs/handoff.md#try-the-example) · [观看视频](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/handoff.mp4) · [查看完整动图](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff.gif)

<br>

## 快速开始

EverOS Voiceprint 支持 **Windows、macOS 和 Linux**。克隆仓库即可获取交互示例。[截图、动图和视频](docs/gallery.md) 单独托管在 GitHub Releases。

```bash
git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

**先用本机 EverOS 实时读写。** 安装 [uv](https://docs.astral.sh/uv/) 后，在仓库目录运行以下命令。

```bash
uv run scripts/capture_showcase.py --serve
```

打开[本机试用页](http://127.0.0.1:8766/#studio)，为 A、B 各记一条偏好，再分别提问。仅「亲自试试」页实时读写本机 EverOS，五个示例场景仍使用公开的回放记录。按 Ctrl+C 正常退出后清除临时数据。需要离线转写和持久化记忆时，继续安装下方的完整语音房。

**要用自己的声音？** 安装 **Git** 和带有 `venv`、pip 的 **64 位 Python 3.11**，准备好 **Chrome 或 Edge**，以及麦克风或单人说话的 WAV 文件。

**用普通话试一试。** 首次运行前，如果还没有 `.env`，请将 `.env.example` 复制为 `.env`。在 `.env` 里设置 `ASR_MODEL=paraformer-zh`，保留 `ASR=on`，这样可以跳过默认的英文转写模型。已经启动过的用户修改后重启服务即可，原有声纹会保留。

| 操作系统 | 终端 | 启动命令 |
| --- | --- | --- |
| Windows x64 | PowerShell | `.\run.bat` |
| macOS（Apple 芯片） | 终端 | `./run.sh` |
| Linux x86-64 | Bash | `./run.sh` |

启动后打开 [127.0.0.1:8765](http://127.0.0.1:8765)，等 **Voiceprint** 和 **Transcription** 加载完成。在终端按 `Ctrl+C` 可以停止服务。

**首次启动**会创建 `.venv` 并补齐缺失的 `.env`，安装 CPU 版依赖，拉取 3D-Speaker，并下载约 2 GB 的语音模型。之后启动会复用本地环境和模型缓存。

在 **EverOS offline** 模式下，可以录入声纹、转写对话、起草本地交接单。要检索过往记忆，请先[连接 EverOS](#数据流向)，再试试[两个人的咖啡偏好](#两个人的咖啡偏好)。

[平台与测试范围](docs/guide.md#platforms) · [选择 Python 版本](docs/guide.md#setup) · [常见问题](docs/guide.md#troubleshooting)

<br>

## 即刻复用模块

除了整套运行，仓库里的后端客户端和前端引擎都保持**极简解耦、零打包构建**，可以直接拷进你自己的项目里用：

| 模块 | 依赖 | 做什么 | 直接怎么用 |
| --- | --- | --- | --- |
| [`server/everos.py`](server/everos.py) | `requests` | 生产级 EverOS v2 客户端，支持 Cloud 与自托管 `add / flush / search / working / knowledge` 及严格写回校验 | `client = EverOS(base_url, api_key, "/api/v2", "app", "proj")` 后直接调用 `client.add(...)` / `client.search(user_id, query)` |
| [`server/voiceprint.py`](server/voiceprint.py) | `torch`, `torchaudio`, `3D-Speaker` | 本地 CAM++ 192 维声纹提取 + 能量门限 VAD（`speech_region`） | `vp = Voiceprint(repo_dir, model_id); emb = vp.embed(wav_16k)` |
| [`web/voice-engine.js`](web/voice-engine.js) + [`web/memory.js`](web/memory.js) | **零依赖**（纯 JS） | 浏览器端声学特征提取 + 带阈值与领先幅度（margin）的余弦匹配与所有权校验 | `VoiceprintEngine.extractVoiceprint(pcm, sr)` → `SpeakerMemory.match(emb, profiles)` |
| [`web/optical-stage.js`](web/optical-stage.js) + [`web/device-art.js`](web/device-art.js) | **零依赖**（原生 WebGL） | 体积光柱 + 光学景深散景 + 法线高光粒子引擎（3 人语音房与 4 大设备雕塑） | 引入脚本后调用 `OpticalStage.createRoomStage(canvas, labelsEl)` 或 `deviceArt(canvas, onPick)` |
| [`web/pov-video.js`](web/pov-video.js) | **零依赖**（Canvas 2D） | 第一视角车库视频流 + OCR 锁定动效 + 本地 MP4/WebM/图片切换播放器 | `PovVideo.createPovPlayer(canvas, {video, img})` |

```python
# 5 行代码把 EverOS 按说话人隔离记忆接入你自己的 Python 服务
from server.everos import EverOS

everos = EverOS("http://127.0.0.1:8000", "", "/api/v2", "my_app", "default")
everos.add("room__001", "001", "Maya", "空调 21 度，导航避开高速。", 1765876200000)
everos.flush("room__001")
hits = everos.search("001", "我的驾驶设置是什么？", top_k=3)
```

<br>

## 两个人的咖啡偏好

两个人共用一支麦克风，问同一个问题，看看各自能找回什么。请先征得所有人的录音同意，并[连接云端或开源版](#数据流向)。每次只让一人说话，换人时稍停一秒。下表用普通话举例，动图演示英文操作。

**[看 EverOS 如何记住两个人的咖啡偏好 · 27 秒](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/voice-replies-zh.mp4)** &nbsp; Lin 说喜欢喝热拿铁，Zhou 说喜欢冰美式。**第 8 秒**可以看到 EverOS 按说话人 ID 保存的[两句原话](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/saved-to-everos.webp)。**第 11 秒**切到 Ask，听听两个人问同一个问题时，助手分别怎么回答。

视频使用合成语音，写入和检索来自 [EverOS 开源版的实际运行记录](docs/data-flow.md#verification)。本地测试程序在提取时直接用原话作摘要。下方动图用模拟输入和响应演示相同的两种偏好。

<table>
<tr>
<td width="50%" valign="middle">

### 1. 录入声纹

展开 **Enroll / Upload audio**，填入姓名 Lin Yue 和用户 ID `001`。点击 **Record 8 s**，用中文自然说一段话即可，英文示例可以跳过。再为 Zhou Yan 录入声纹，用户 ID 填 `002`。

[了解访客身份](docs/guide.md#guest-profiles)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.gif" width="100%" alt="为 Lin Yue 录入声纹，并确认用户 ID 为 001。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. 分别记下偏好

选择 **Remember**，点击 **Start listening**，允许浏览器使用麦克风。请 Lin 说“我喜欢喝热拿铁”，再请 Zhou 说“我喜欢冰美式咖啡”。

[核对写入结果](docs/data-flow.md#follow-one-turn)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.gif" width="100%" alt="两人轮流说出咖啡偏好，各自的卡片显示对应发言。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. 提取一次，分别提问

点击 **Extract memories**。索引更新后，切到 **Ask**，确认显示 **Voice on**。让两个人分别问“你还记得我最喜欢喝什么咖啡吗？”，听听两次回答有什么不同。

[对比两次检索](docs/data-flow.md#verification)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.gif" width="100%" alt="同一个问题，Lin 找回了热拿铁，Zhou 找回了冰美式。"></picture></a>
</td>
</tr>
</table>

点击 **Extract memories**，页面会在 5 秒后查询一次新记忆。如果索引还在更新，稍等片刻再点 **Refresh**。

### 语音回复

**Ask** 默认用本机的中文或英文语音，读出排在最前面的匹配结果。简单的偏好会整理成一句话，其他内容会读出摘要片段。检索成功但没有匹配时，会说“我还没有这条记忆”。**Remember** 保持安静。

- **连续提问**　保持麦克风开启。上一句问“你还记得我最喜欢喝什么咖啡吗？”，接着可以问“那要加糖吗？” 对这类简短追问，系统只在 90 秒内、连续两次识别为同一人时，才会把上一句问题带入检索。换人、停止监听或切回 **Remember** 都会断开上下文。
- **打断与重播**　麦克风已启用回声消除时，可以直接开口打断。点 **Stop reply** 或按 **Esc** 也可以停止播报，麦克风会继续听。点 **Replay** 重听，点 **Voice on** 关闭自动朗读。公共场合建议用耳机。
- **只看到文字**　确认已设置 `ASR_MODEL=paraformer-zh` 并重启服务。若页面提示缺少本机普通话语音，请在系统中安装相应语音包，重新打开浏览器再试。页面会保留文字答案和可展开的原始记忆。

<details>
<summary><strong>可选 · 让语言模型结合多条记忆回答</strong></summary>

只配 EverOS 即可听到记忆摘要。需要综合多条记忆时，可以在 Voiceprint 的 `.env` 里单独配置兼容 Chat Completions 的服务，重启后生效。示例使用本机模型服务，请把模型名换成已加载的模型。

```dotenv
REPLY_BASE_URL=http://127.0.0.1:11434/v1
REPLY_MODEL=your_model_name
REPLY_API_KEY=
```

服务地址以 `/v1` 结尾。远程服务请使用 HTTPS，如需密钥，填写该服务自己的密钥。启用后，模型会收到当前问题、必要时的上一句问题，以及最多三条属于当前说话人的记忆摘要。关闭朗读只会静音。清空 `REPLY_MODEL` 并重启才会停用模型。模型超时或返回无效内容时，应用会改读记忆摘要。

</details>

每人说完后，展开 **EverOS request**。在 **Remember** 模式下，`messages[0].sender_id` 应该依次是 `001` 和 `002`。返回 `accumulated` 表示 EverOS 已收到消息，记忆可能还在提取中。切到 **Ask** 后，检查每次检索的 `user_id` 是否对应提问者。问题只用于检索，不会写成新的偏好。结束时点击 **Stop listening** 释放麦克风。

<details>
<summary><strong>使用录音文件、访客身份和检索技巧</strong></summary>

- 上传 WAV 录入声纹时，音频至少 3 秒，其中有效语音至少 1.5 秒。用文件模拟对话时，点击 **Upload a WAV for one turn**，每次上传一个人的一段发言。
- 在 **Remember** 模式下，如果新声音和已有声纹差异足够大，系统可以创建临时访客身份。确认身份后，通过 **Claim** 关联长期使用的用户 ID。
- 动图里的两句英文是 “My favorite coffee is a hot latte.” 和 “My favorite coffee is an iced Americano.”。用英文模型时，可以让两个人分别问 “What is my favorite coffee?”。关键词检索时，陈述和问题都包含 “coffee” 会更容易匹配。使用云端混合检索时还可以试试 “What’s my usual order?”。
- 动图缩短了录音和等待时间。[查看五人演示](docs/gallery.md#motion-studies) · [本地 API](docs/guide.md#local-api)

</details>

<br>

## 同一个人，四种设备

以下是独立的离线模拟，保留了语音房的转写导入和桌面放杯子示例。手动选择说话人，给一句话配上温度、照片、屏幕内容或手势，看看设备如何理解「这样」和「这里」。这些操作不会写入 EverOS 或控制硬件。

[观看 42 秒离线版演示](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/devices.mp4)

直接[打开独立模拟页 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html)（无需安装），或克隆仓库后打开 [web/devices.html](web/devices.html) 离线体验。应用已启动时，也可以点击 [Device demos ↗](http://127.0.0.1:8765/devices)。先为 **Maya**（`001`）选一个温度，依次点击 **Remember** 和 **Recall**。再切到 **Jules**（`002`），换个温度试一遍。同一个问题，两个人各有自己的答案。

<details>
<summary>展开四个设备模拟</summary>

<table>
<tr>
<td width="50%" valign="middle">

### 智能座舱

*“这样就挺舒服。”*

Maya 在中控屏上调好了空调。她没说几度，座舱也能把这句话和当时的温度一起记下。换 Jules 开车，同一块屏幕就能调出他自己的偏好。

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.gif" width="100%" alt="智能座舱在同一块中控屏上为 Maya 找回 19 °C，为 Jules 找回 23 °C。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 智能眼镜

*“帮我记一下车停在哪儿。”*

选好车位牌上的楼层和车位号，还可以手动配上一张本地照片。回来找车时，照片和位置一起显示。

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.gif" width="100%" alt="智能眼镜演示中，说话人找回自己停车的楼层和车位号。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 电脑

*“明天就从这儿接着看。”*

把正在看的演示文稿和当前页码一起记下。第二天早上，问一句就知道昨天看到哪一页。

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.gif" width="100%" alt="第二天找回前一天查看的演示文稿和页码。"></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 桌面机械臂

*“我的杯子放这儿。”*

指一指桌面的左侧、中间或右侧。下次再开口时，就能预览机械臂会把你的杯子放在哪里。

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.gif" width="100%" alt="通过指向手势标出说话人习惯放杯子的位置。"></picture></a>
</td>
</tr>
</table>

</details>

四个场景均为模拟演示。每个人在每种设备上各有一条记忆，只保留在当前标签页，刷新或重置即可清空。演示不会写入 EverOS，也不会控制真实设备。

**用自己的话试一次。** 启动应用，在语音房里用 **Remember** 录一段话。确认说话人已有名字，再到设备演示里点 **Use a room transcript**，从本地语音房选一条转写，配上当时的设备信息。原始录音仍按[语音房的数据流向](#数据流向)处理。

<br>

## 数据流向

<a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-zh.webp">
  <picture>
    <source media="(max-width: 680px) and (prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-zh-mobile.webp">
    <source media="(max-width: 680px)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-zh-mobile.gif">
    <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-zh.webp">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-zh.gif" width="100%" alt="Voiceprint 在本地识别 Lin Yue 并转写语音。Remember 将文本和 sender_id 001 发往选定的 EverOS 云端或开源版。Ask 用 user_id 001 检索，返回记忆片段。">
  </picture>
</a>

音频和声纹向量留在运行 Voiceprint 的电脑上。本地记录还包括用户 ID 和对话转写，提问也会保留。每次只使用一种方式处理新的记忆请求。

| 运行方式 | 文字存在哪里 | 如何检索 |
| --- | --- | --- |
| **本地预览** | 保存在 `data/registry.json`。 | 可以预览请求，不会发起远程检索。 |
| **[EverOS Cloud](docs/data-flow.md#everos-cloud)** | Voiceprint 使用云端密钥，将文字和元数据发送到 `api.evermind.ai`。 | 默认使用混合检索，结合关键词和向量匹配。 |
| **[EverOS 开源版](docs/data-flow.md#everos-open-source)** | Voiceprint 访问你部署的服务器。EverOS 在服务器上写入 Markdown，也可能把文本发送给你配置的模型服务商。 | 基础配置支持个人记忆的关键词检索。配置向量模型后可以启用混合检索。 |

<details>
<summary><strong>连接 EverOS Cloud</strong></summary>

在 [EverOS 控制台](https://everos.evermind.ai) 创建密钥。建议单独建一个测试项目。停止 Voiceprint，在本地编辑自动生成的 `.env`，把占位符换成自己的密钥。请勿把密钥提交到 Git。

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_KEY=your_cloud_key_here
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

重新启动 Voiceprint 并刷新页面，然后[检查第一次云端写入](docs/data-flow.md#follow-one-turn)。

</details>

<details>
<summary><strong>连接 EverOS 开源版</strong></summary>

在独立的 **Python 3.12** 环境里启动 [EverOS 开源服务](docs/data-flow.md#everos-open-source)，保持服务运行。检查[服务状态](http://127.0.0.1:8000/health)，再到另一个终端编辑 Voiceprint 的 `.env`。

```dotenv
EVEROS_BASE_URL=http://127.0.0.1:8000
EVEROS_API_KEY=
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

重新启动 Voiceprint 并刷新页面。用于提取记忆的模型密钥填在 **EverOS 服务器**的配置中。使用默认的本机服务时，`EVEROS_API_KEY` 留空。

</details>

在页面右上角确认当前连接的服务，再展开 **EverOS request** 查看实际响应。切换服务不会自动上传之前的本地对话。

### 从发言到交接单

| 操作 | 发生了什么 |
| --- | --- |
| **Remember** | 本地声纹匹配确定说话人的 ID，EverOS 可以把转写文本暂存在本次会话的工作记忆中。 |
| **Extract memories** | EverOS 可以从对话中提取情景记忆（Episodic Memory）和具体事实（Atomic Facts），并更新个人画像（Profile）。索引更新还需要一些时间。 |
| **Ask** | 每轮重新识别声纹，按用户 ID 检索。页面展示回答和依据，再根据语音开关决定是否朗读。 |
| **Open handoff → Find context** | 按说话人检索本次会话的工作记忆和个人历史。启用其他来源后，还会用你输入的主题查询团队知识库和 Agent 的过往案例与技能。 |
| **Review handoff** | 核对依据，引用文档，把确认过的字段导出为 Markdown。交接页只读取远程资料。 |

一段发言不会自动成为团队规则或 Agent 的执行经验。[查看各类记忆的存储位置](docs/handoff.md#storage-by-deployment) · [连接知识库与 Agent](docs/handoff.md#connect-shared-sources)

<br>

## 隐私与限制

当前版本没有登录和访问控制，请仅在本机通过回环地址使用。多人同时说话时尤其容易误判。声纹匹配用于把发言关联到相应用户，不能用于身份认证。匹配结果不明确时，系统会跳过写入、检索和声纹更新。

**Remove** 和 **Clear** 只影响本地记录。使用真实对话前，请了解[存储、访客身份迁移与删除范围](docs/data-flow.md#storage-and-deletion)。

[配置项](docs/guide.md#configuration) · [运行测试](docs/guide.md#tests) · [实现与验证范围](docs/data-flow.md#verification) · [贡献指南](CONTRIBUTING.md)

<br>

## 致谢

感谢**阿里巴巴**的语音研究团队和开源社区的贡献，让声纹识别和语音转写都能在本地运行。

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) 提供说话人识别工具。相关论文包括 [Yafeng Chen 等，*3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971) 和 [Hui Wang 等，*CAM++*，Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html)。
- [FunASR](https://github.com/modelscope/FunASR) 提供语音转写，详见 [Zhifu Gao 等，*FunASR*](https://arxiv.org/abs/2305.11013)。[ModelScope](https://github.com/modelscope/modelscope) 提供 [CAM++ 声纹模型](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common)和[英文 Paraformer 模型](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020)。
- [EverMind 的 EverOS](https://github.com/EverMind-AI/EverOS) 负责记忆的存储、提取与检索。本地服务使用 [PyTorch](https://github.com/pytorch/pytorch)、[TorchAudio](https://github.com/pytorch/audio) 和 [FastAPI](https://github.com/fastapi/fastapi)。

单色粒子房间的灵感来自电影《超人：钢铁之躯》（2013）中由金属针阵构成的动态影像。[WebGL 场景](web/room.js) 由本项目原创实现。

<br>

## 许可证

[MIT](LICENSE) © 2026 Elliot Chen。第三方代码、模型权重和托管服务适用各自的许可条款。详见[上游项目与许可证](docs/guide.md#upstream-sources)。
