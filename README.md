<h1 align="center">EverOS Voiceprint</h1>

<p align="center">
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">
  <strong>五个端侧场景，五种感知方式，共用同一套长期记忆。</strong><br>
  多人共麦靠声纹、智能眼镜靠第一视角视频、电脑靠跨会话上下文、座舱与机械臂靠状态与空间动作——底层都由 EverOS 统一写入、抽取与召回。
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/"><strong>3D 语音房 ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#release"><strong>Voice Isolator 抗叠音 ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html"><strong>五大全屏场景 ↗</strong></a> &nbsp;·&nbsp;
  <a href="#voice-isolator--抗叠音与目标人声隔离">抗叠音实测</a> &nbsp;·&nbsp;
  <a href="#快速开始">快速开始</a> &nbsp;·&nbsp;
  <a href="#即刻复用模块">即刻复用</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">演示集</a>
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-zh-v4.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-zh-anim-v1.webp" width="960" alt="林月、周言、小满站在全屏光学粒子声场中，轮流问同一句「我平时喝什么？」时各自点亮香槟金色光束并按声纹 ID 隔离召回偏好。">
    </picture>
  </a>
</p>

[**进入 3D 粒子语音房**](https://cyfyifanchen.github.io/EverOS-VoicePrint/) · [**Voice Isolator 抗叠音实听**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#release) · [**五大全屏端侧场景**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html) · [发布交接单](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=zh)

点开 3D 语音房里的「三人轮问同一句」，可以直接看到林月、周言和小满共用一支麦克风时如何各自召回偏好；也可以点「走进房间 · 3 秒亲测」录一段自己的声音。自动演示用合成录音特征匹配声纹，并展示 [EverOS 1.8.0 真实运行记录](web/room-traces.json)。浏览器录音和键盘输入仅留在当前页面；可选转写可能将音频发往浏览器的语音服务商。

主语音房预设回答与五场景全部 27 条示范音频均由开源 [Qwen3-TTS 1.7B CustomVoice](https://github.com/QwenLM/Qwen3-TTS) 提前合成（中文 Serena / Dylan / Uncle_Fu，英文 Aiden），播放时只加载短音频。朗读自定义文字可点击「本地合成」在浏览器端下载约 370 MB 的 [Kokoro 模型与运行库](docs/showcase.md#spoken-replies)，无需 TTS API 密钥。

<br>

## Voice Isolator · 抗叠音与目标人声隔离

在真实会议室、车内主副驾或嘈杂办公区，**多人同时开口**会让传统声纹拒识、更会把旁人说的话串写进当前用户的长期记忆。本仓库现已集成开源 [VoxLock](https://github.com/arbazsiddiqui/voxlock) Voice Isolator（Apache-2.0，74 MB `int8` ONNX，24 ms 算法延迟，纯 CPU 单核实测 **RTF 0.30**）：直接复用 `/api/enroll` 保存的 3 秒参考音，支持 **`auto`（去背景串音）**、**`target`（锁目标人，`<3s` 短指令首帧即隔离）** 与 **`multi`（0 dB 叠音自动拆轨，把一段混音拆成多条干净记忆分别写入各自 `sender_id`）**。

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#release">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voxlock-isolator-zh-v1.webp" width="960" alt="VoxLock 抗叠音与目标人声隔离在线 A/B 实听界面：0 dB 会议室双人叠音一键拆出林月（CAM++ 0.773, CER 0.0%）与周言（CAM++ 0.804, CER 0.0%）各自独立记忆。">
  </a>
</p>

[**▶ 在线实听：会议室 0 dB 双人叠音拆轨 ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#release) &nbsp;·&nbsp; [**▶ 在线实听：智能座舱 +3 dB 主副驾抗串音 ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#drive)

| 本地中文实测场景（CAM++ + Paraformer ZH + VoxLock `int8` 单核 CPU） | 未开隔离 Raw | 开启 VoxLock 后 |
| --- | --- | --- |
| **会议室 0 dB 等音量同时插话**（林月 + 周言） | ❌ 林月丢失（`0.254`），ASR 揉成假记忆（CER `65.5%`） | ✅ **同一段录音拆出双轨**：林月 `0.773`（**CER 0.0%**）+ 周言 `0.804`（**CER 0.0%**） |
| **智能座舱 +3 dB 主副驾插话**（21°C vs 23°C） | ❌ 误认成副驾（`0.608`），9 处串词覆盖主驾偏好 | ✅ 锁定主驾 `0.707`（0 串词），且可反向提取 `-3 dB` 副驾 `0.731`（0 串词） |
| **短指令 `1.87s`（`< 3s`）+ 0 dB 强干扰** | ❌ 拒识（margin `0.043`），盲模式 `< 3s` 会跳过 | ✅ 复用 3 秒注册音首帧隔离，CAM++ **`0.751`**（margin `+0.651`） |
| **安静原声回归（无干扰）** | CAM++ `0.810` | ✅ CAM++ **`0.813`**，ASR 逐字无损（`multi` 模式单人更走零延迟快通道） |

```bash
# 本地服务一键开启 Voice Isolator（可选依赖，未安装时自动零侵入回退）
.venv/bin/pip install -r requirements-voxlock.txt   # Windows: .venv\Scripts\pip install -r requirements-voxlock.txt
VOICE_ISOLATION=multi ./run.sh                      # 支持 off | auto | target | multi
```

<br>

## 五个场景，五种方式，同一套记忆

把 AI 放进真实硬件后，五个场景根本不该共用同一种交互入口：多人共用的设备靠**声纹**分清归属，个人穿戴靠**第一视角视频**自动捕捉关键帧，已登录的电脑靠**跨会话上下文**续接进度，机械臂把**声纹与空间摆放习惯**绑在一起。入口各不相同，底层都落在同一件事——把记忆写对人、在需要的时候准确召回。

打开[五大全屏场景](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html)即可在桌面端和手机端直接互动（按数字键 `1–5` 切场景、`Space` 播放、拖拽画布旋转时界面自动淡化；点击任意动态预览直接进入对应全屏 3D 场景）：

<table>
<tr>
<td width="42%" valign="middle">

### 01 · 声纹识别（多人共麦）

**方式**：本地声纹比对 + `user_id` 隔离检索

会议室共用一支麦克风，问同一句「上次会上我负责跟进什么」：Maya 找回 Android 崩溃率，Jules 找回安装路径对比，**未登记访客**自动跳过检索不串记忆。内置 **VoxLock 抗叠音实听对比**，可现场对比 0 dB 两人同时插话前后的声纹与转写拆轨效果。

[进入全屏体验 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#release) &nbsp;·&nbsp; [抗叠音实听对比 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#release)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#release">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-release-zh-v5.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-release-zh-anim-v1.webp" width="100%" alt="01 声纹识别全屏 3D 粒子会议室动态演示：Maya、Jules 与未登记访客按声纹隔离检索。">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 02 · 智能座舱（声纹 + 状态）

**方式**：声纹辨认驾驶员 + 空调与路线偏好

家人共用一辆车，开口即恢复各自习惯：Maya 切回 21 °C 座椅通风与弯曲景观避高速 AR-HUD，Jules 切回 23 °C 风量一档与高速优先车道。支持开启 **VoxLock 目标人声隔离**，主副驾同时说话也不串记偏好。

[进入全屏体验 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#drive) &nbsp;·&nbsp; [主副驾抗串音实听 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?voxlock=1#drive)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#drive">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-drive-zh-v6.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-drive-zh-anim-v1.webp" width="100%" alt="02 智能座舱全屏 3D 动态演示：Maya 21°C 景观避高速与 Jules 23°C 高速优先 AR-HUD 实时切换。">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 03 · 智能眼镜（第一视角视频）

**方式**：无需声纹或手动拍照，第一视角视频流自动抽取关键帧

09:14 步入地库，09:16 第一视角实景视频流帧同步 OCR 锁定柱标 `B2·18` 与东侧电梯写入 EverOS，14:30 回来找车时右镜片直接投射 3D 立体步行路线。支持点击右上角视频窗重播、放大剧场预览，或上传本地 MP4/WebM/照片实测。

[进入全屏体验 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#glasses)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#glasses">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-glasses-zh-v7.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-glasses-zh-anim-v1.webp" width="100%" alt="03 智能眼镜全屏 3D 动态演示：09:14 实景第一视角步入地库、09:16 帧同步 OCR 锁定 B2·18 写入 EverOS、14:30 右镜片投射 3D 步行路线。">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 04 · 桌面电脑（游戏 AI 战备搭档）

**方式**：个人登录态无需声纹，跨天游戏战术与配装记忆

昨夜 23:40 卡关团灭时自动记住 Boss 阶段破绽与冰霜配装；今日 20:15 上线直接投射 **3D 全息战局**、Boss 血条、弱点锁定环、`[Q][E][R][F][SHIFT]` 技能栏与 0.8s 侧闪轨迹。支持直接点击左侧配装翼/右侧雷达翼切换副本（熔岩巨像 / 霜狼神殿），或在右下角抽屉调整战备配装。

[进入全屏体验 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#pc)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#pc">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-pc-zh-v7.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-pc-zh-anim-v2.webp" width="100%" alt="04 桌面电脑游戏 AI 战备搭档全屏 3D 动态演示：高细节双涡轮风扇游戏机身投射 Boss 血条、持剑重甲熔岩巨像、左右全息配装与雷达翼，并在熔岩巨像与霜狼神殿间跨天切换。">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 05 · 具身机械臂（空间动作）

**方式**：听声辨人 + 物理空间摆放习惯

两位工程师共用工作台。切换 Maya / Jules 或直接点击 3D 工作台左/右托盘，机械臂现场按 60fps 逆运动学（IK）轨迹把样件放到左侧交接区（避开右侧检测仪）或右侧夹具侧。

[进入全屏体验 ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#robot)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#robot">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-robot-zh-v6.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-robot-zh-anim-v1.webp" width="100%" alt="05 具身机械臂全屏 3D 动态演示：机械臂按声纹识别沿抛物线轨迹在左侧交接区与右侧夹具间实时运送样件。">
    </picture>
  </a>
</td>
</tr>
</table>

每个场景左下角都可以展开**查看检索依据**，核对 EverOS `add / flush / search` 请求与响应 JSON（`sender_id` → `extracted` → `user_id`）；右下角按钮可打开交互抽屉自定义温度、导入本地视频/照片、调整战备配装或演练机械臂落点（仅当前标签页生效，不上传任何数据）。

| 体验入口 | 实际运行方式与数据边界 |
| --- | --- |
| [五场景全屏体验](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html) | 浏览器现场比对合成语音特征，回放 EverOS 开源版 1.8.0 的[真实运行记录](web/everos-traces.json)；智能眼镜与电脑场景演示多模态关键帧与跨会话工作区恢复。 |
| [亲自试试（Studio）](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html#studio) | 手选说话人或录入最多三人声纹并读写自定义偏好；在 GitHub Pages 上仅存当前页面内存，刷新清空。 |
| [本机实时 EverOS](#快速开始) | 一条 `uv run` 命令在本地拉起临时 EverOS 1.8.0 实例，实时写入、提取、检索你的自定义内容，退出后清理临时数据。 |
| [完整本地语音房](#两个人的咖啡偏好) | 本地运行 CAM++ 声纹 + FunASR 离线转写，接入 EverOS Cloud 或自托管开源版实现持久化记忆。 |

> 另保留独立的轻量离线模拟页 [web/devices.html](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html)（支持在运行本地语音房时直接导入真人转写记录，详看[演示集](docs/gallery.md#four-devices-one-voice)）。[如何复现回放记录](docs/showcase.md) · [交接单示例](examples/decision.md)

<br>

## 快速开始

支持 **Windows、macOS 和 Linux**。克隆仓库即可获取全部可运行代码与交互页面，媒体文件托管于 GitHub Releases，保持仓库轻量。

```bash
git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

### 方式 A · 30 秒用本机 EverOS 实时读写（无需模型密钥）

安装 [uv](https://docs.astral.sh/uv/) 后直接运行：

```bash
uv run scripts/capture_showcase.py --serve
```

打开 [http://127.0.0.1:8766/#studio](http://127.0.0.1:8766/#studio)，为 A、B 各记一条偏好再分别提问，体验真实的 EverOS 1.8.0 写入、提取与按人检索。按 `Ctrl+C` 正常退出后自动删除临时数据。

### 方式 B · 运行完整本地语音房（CAM++ + FunASR + 持久化 EverOS）

准备好 **Git**、带 `venv` 和 `pip` 的 **64 位 Python 3.11**，以及 **Chrome 或 Edge**。如需普通话转写，先将 `.env.example` 复制为 `.env` 并设置 `ASR_MODEL=paraformer-zh`（保留 `ASR=on`）。

| 操作系统 | 终端 | 启动命令 |
| --- | --- | --- |
| Windows x64 | PowerShell | `.\run.bat` |
| macOS（Apple 芯片） | 终端 | `./run.sh` |
| Linux x86-64 | Bash | `./run.sh` |

启动后打开 [http://127.0.0.1:8765](http://127.0.0.1:8765)，等待 **Voiceprint** 和 **Transcription** 加载就绪。首次启动会自动创建 `.venv`、安装 CPU 版依赖、拉取 3D-Speaker 并缓存约 2 GB 语音模型，后续启动直接复用缓存。

在 **EverOS offline** 模式下可以先试声纹录入、离线转写和本地交接单；要检索历史记忆，按下方[数据流向](#数据流向)填入 EverOS Cloud 密钥或指向本机开源版即可。[平台与测试范围](docs/guide.md#platforms) · [常见问题](docs/guide.md#troubleshooting) · [开启 VoxLock 抗叠音](#voice-isolator--抗叠音与目标人声隔离)

<br>

## 即刻复用模块

除了整套运行，仓库里的 Python 客户端和浏览器前端引擎全部**极简解耦、零打包构建**，可以直接拷进你自己的项目里用：

| 模块 | 依赖 | 做什么 | 直接怎么用 |
| --- | --- | --- | --- |
| [`server/everos.py`](server/everos.py) | `requests` | 生产级 EverOS v2 客户端，支持 Cloud 与自托管 `add / flush / search / working / knowledge` 及严格写回校验 | `client = EverOS(base_url, api_key, "/api/v2", "app", "proj")` 后直接调用 `client.add(...)` / `client.search(user_id, query)` |
| [`server/voiceprint.py`](server/voiceprint.py) | `torch`, `torchaudio`, `3D-Speaker` | 本地 CAM++ 192 维声纹提取 + 能量门限 VAD（`speech_region`） | `vp = Voiceprint(repo_dir, model_id); emb = vp.embed(wav_16k)` |
| [`server/isolator.py`](server/isolator.py) | `voxlock`（可选，Apache-2.0） | CPU ONNX 目标人声隔离 + 3 秒参考音缓存 + 会议室叠音多说话人拆轨 | `iso = VoiceIsolator(); clean, meta = iso.isolate(wav, sample=ref_3s)` |
| [`web/voice-engine.js`](web/voice-engine.js) + [`web/memory.js`](web/memory.js) | **零依赖**（纯 JS） | 浏览器端声学特征提取 + 带阈值与领先幅度（margin）的余弦匹配与所有权校验 | `VoiceprintEngine.extractVoiceprint(pcm, sr)` → `SpeakerMemory.match(emb, profiles)` |
| [`web/optical-stage.js`](web/optical-stage.js) + [`web/device-art.js`](web/device-art.js) | **零依赖**（原生 WebGL） | 体积光柱 + 光学景深散景 + 法线高光粒子引擎（3 人语音房与 4 大设备雕塑） | 引入脚本后调用 `OpticalStage.createRoomStage(canvas, labelsEl)` 或 `deviceArt(canvas, null, {onPick})` |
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

## 一次发布交接

**Android 新版本已经推给了 10% 的用户，要不要继续扩大灰度范围？** Jules 报告的崩溃率是 **0.7%**，团队发布规范要求**连续 24 小时低于 0.5%**。Maya 决定暂缓放量，由 Priya 接手排查。

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=zh">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-zh-v3.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-zh-anim-v1.webp" width="960" alt="发布交接单动态演示：切换「会议中」与「提取后」、展开情景记忆原子事实，并依次点选 Maya、Jules、Priya 同步点亮 3D 粒子房间与跨源记忆。">
    </picture>
  </a>
</p>

- **谁说了什么**：点击左侧 Maya、Jules、Priya 的任意一句发言，3D 粒子房间同步点亮对应说话人并关联其 EverOS 用户 ID。
- **会议中 → 提取后**：切换右上角时间轴，对比会话缓冲区里的原话与提取后的情景记忆、原子事实（如 0.7% 崩溃率）及个人画像。
- **核对依据并导出**：展开团队知识库里的 Android 发布规范与 Agent 过往冷启动排查案例，一键引用进决策记录并导出 Markdown 交接单。

[**在线体验中英双语交接单 ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=zh) · [体验说明](docs/handoff.md#try-the-example) · [交接单示例](examples/decision.md) · [观看演示视频](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/handoff.mp4)

<br>

## 两个人的咖啡偏好

部署好本地语音房并[连接云端或开源版 EverOS](#数据流向)后，两个人共用一支麦克风、问同一个问题，就能端到端验证本地 CAM++ 声纹 + FunASR 转写 + 记忆隔离 + 语音回复。

**[观看 27 秒实录视频（普通话）](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/voice-replies-zh.mp4)** &nbsp; Lin 说喜欢喝热拿铁，Zhou 说喜欢冰美式。**第 8 秒**可以看到 EverOS 按说话人 ID 保存的[两句原话](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/saved-to-everos.webp)，**第 11 秒**切到 Ask，听两个人问同一句话时助手分别给出的语音回答。

1. **录入声纹**：展开 **Enroll / Upload audio**，分别为 Lin Yue（`001`）和 Zhou Yan（`002`）录一段 3–8 秒自然语音。
2. **分别记下偏好**：切到 **Remember** 点 **Start listening**，依次说出各自咖啡偏好（请先征得录音同意，换人稍停一秒）。
3. **提取并分别提问**：点 **Extract memories**，索引更新后切到 **Ask** 并开启 **Voice on**，两人分别问「你还记得我最喜欢喝什么咖啡吗？」。

<details>
<summary><strong>展开详细步骤、语音回复配置与 WAV 文件技巧</strong></summary>

- **语音回复与打断**：**Ask** 默认用本机中英文语音读出首条匹配结果；无匹配时回复“我还没有这条记忆”；**Remember** 保持安静。开启回声消除时可直接开口打断，或点 **Stop reply** / 按 `Esc` 停止播报；90 秒内连续同一人的简短追问（如“那要加糖吗？”）会自动带入上一句问题。
- **可选 · 接入语言模型综合多条记忆**：只配 EverOS 即可播报记忆摘要。如需综合多条记忆生成自然回复，在 `.env` 里配置兼容 Chat Completions 的端点（如本机 Ollama），重启后生效：

```dotenv
REPLY_BASE_URL=http://127.0.0.1:11434/v1
REPLY_MODEL=your_model_name
REPLY_API_KEY=
```

- **核对请求与使用 WAV 文件**：每轮说完展开 **EverOS request**，确认 Remember 时 `messages[0].sender_id` 与 Ask 时 `user_id` 准确切换。上传 WAV 录入需至少 3 秒（含 ≥1.5 秒有效人声）；陌生声音在 Remember 下会创建临时访客，确认身份后通过 **Claim** 绑定长期 ID。[完整图文动图步进指南见演示集](docs/gallery.md#in-the-app) · [本地 API](docs/guide.md#local-api)

</details>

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

音频和声纹向量始终留在运行 Voiceprint 的本机电脑上，不会上传原始录音。每次只启用一种记忆后端：

| 运行方式 | 文字存在哪里 | 如何检索 |
| --- | --- | --- |
| **本地预览** | 保存在 `data/registry.json` | 仅预览请求结构，不发起远程检索。 |
| **[EverOS Cloud](docs/data-flow.md#everos-cloud)** | 使用你的云端密钥发往 `api.evermind.ai` | 默认混合检索（关键词 + 向量）。 |
| **[EverOS 开源版](docs/data-flow.md#everos-open-source)** | 发往你自托管的 EverOS 服务（本地写 Markdown） | 基础配置支持关键词检索，配置向量模型后支持混合检索。 |

<details>
<summary><strong>连接 EverOS Cloud</strong></summary>

在 [EverOS 控制台](https://everos.evermind.ai) 创建密钥（建议单独建测试项目），停止 Voiceprint 后编辑本地 `.env`，请勿将密钥提交到 Git：

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_KEY=your_cloud_key_here
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

重启并刷新页面后，[核对第一次云端写入](docs/data-flow.md#follow-one-turn)。

</details>

<details>
<summary><strong>连接 EverOS 开源版</strong></summary>

在独立的 **Python 3.12** 环境启动 [EverOS 开源服务](docs/data-flow.md#everos-open-source) 并检查[健康状态](http://127.0.0.1:8000/health)，然后编辑 Voiceprint 的 `.env`：

```dotenv
EVEROS_BASE_URL=http://127.0.0.1:8000
EVEROS_API_KEY=
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

重启并刷新页面即可。记忆提取所需模型密钥配置在 EverOS 服务器侧，本机回环服务 `EVEROS_API_KEY` 留空。

</details>

### 从发言到交接单

| 操作 | 发生了什么 |
| --- | --- |
| **Remember** | 本地声纹匹配确定说话人 ID，EverOS 将转写文本暂存进当前会话的工作记忆。 |
| **Extract memories** | EverOS 从会话抽取情景记忆（Episodic Memory）与原子事实（Atomic Facts），并更新个人画像（Profile）。 |
| **Ask** | 每轮重新识别声纹并按 `user_id` 检索，展示答案与依据并按开关朗读。 |
| **Open handoff → Find context** | 按说话人汇总工作记忆与个人历史，按主题查询团队知识库与 Agent 案例/技能。 |
| **Review handoff** | 核对依据、引用文档并导出确认后的 Markdown 交接单（只读不自动写回远程）。 |

普通发言不会自动写入团队规范或 Agent 经验。[查看各类记忆存储位置](docs/handoff.md#storage-by-deployment) · [连接知识库与 Agent](docs/handoff.md#connect-shared-sources)

<br>

## 隐私与限制

当前版本无登录与权限控制，请仅在本机回环地址使用。多人同时插话时声纹可能误判；声纹匹配用于路由说话人与记忆归属，**不能用于身份认证**。匹配分数不足或差距不够明显时，系统会自动跳过写入、检索和声纹更新。

**Remove** 和 **Clear** 仅影响本地记录。处理真实对话前，请阅读[存储、访客迁移与删除范围](docs/data-flow.md#storage-and-deletion)。

[配置项](docs/guide.md#configuration) · [运行测试](docs/guide.md#tests) · [实现与验证范围](docs/data-flow.md#verification) · [贡献指南](CONTRIBUTING.md)

<br>

## 致谢

感谢**阿里巴巴**语音研究团队与开源社区，让本地声纹识别和离线转写开箱即用：

- [3D-Speaker](https://github.com/modelscope/3D-Speaker)（[Yafeng Chen 等，*3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971)；[Hui Wang 等，*CAM++*，Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html)）
- [FunASR](https://github.com/modelscope/FunASR)（[Zhifu Gao 等，*FunASR*](https://arxiv.org/abs/2305.11013)）与 [ModelScope](https://github.com/modelscope/modelscope) 提供的 [CAM++](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) 及 [Paraformer](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020) 权重
- [EverMind 的 EverOS](https://github.com/EverMind-AI/EverOS) 负责记忆存储、提取与检索；本地服务基于 [PyTorch](https://github.com/pytorch/pytorch)、[TorchAudio](https://github.com/pytorch/audio) 和 [FastAPI](https://github.com/fastapi/fastapi)

单色光学粒子视觉灵感来自电影《超人：钢铁之躯》（2013）中的金属针阵动态影像。零依赖 WebGL 引擎（[`web/optical-stage.js`](web/optical-stage.js)、[`web/device-art.js`](web/device-art.js)、[`web/room.js`](web/room.js)）由本项目原创实现。

<br>

## 许可证

[MIT](LICENSE) © 2026 Elliot Chen。第三方代码、模型权重和托管服务适用各自的许可条款，详见[上游项目与许可证](docs/guide.md#upstream-sources)。
