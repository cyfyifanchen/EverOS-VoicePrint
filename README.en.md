<h1 align="center">EverOS Voiceprint</h1>

<p align="center">
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <strong>English</strong>
</p>

<p align="center">
  <strong>Five edge scenarios. Five ways to sense. One shared memory layer.</strong><br>
  Voiceprint for shared mics, egocentric video for smart glasses, workspace continuity for PCs, and spatial habits for cars &amp; robots — all backed by EverOS.
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en"><strong>3D Voice Room ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#release"><strong>Voice Isolator ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en"><strong>5 Full-Screen Scenes ↗</strong></a> &nbsp;·&nbsp;
  <a href="#voice-isolator--overlap--target-speaker-isolation">Isolation Benchmark</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#reuse-in-your-own-project">Reuse modules</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">Gallery</a>
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-en-v4.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-en-anim-v1.webp" width="960" alt="Lin Yue, Zhou Yan and Xiaoman standing in the full-screen optical particle voice room, asking the same question and each triggering an isolated golden recall beam.">
    </picture>
  </a>
</p>

[**Open the 3D particle room**](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en) · [**Hear Voice Isolator A/B**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#release) · [**5 full-screen edge scenes**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en) · [Project handoff](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=en)

Choose **Ask all 3 the same question** in the 3D room to see how Lin Yue, Zhou Yan and Xiaoman recover separate preferences from one shared mic, or click **Step in · Try your voice (3s)** to test with your own voice. Automatic playback compares acoustic features from synthetic clips and replays [recorded EverOS 1.8.0 traces](web/room-traces.json). Live microphone and keyboard notes stay in the current tab; optional browser dictation may send audio to the browser’s speech provider.

Both the voice-room preset replies and all 27 five-scene showcase clips are pre-rendered with open-source [Qwen3-TTS 1.7B CustomVoice](https://github.com/QwenLM/Qwen3-TTS) (Serena / Dylan / Uncle_Fu for Mandarin, Aiden for English). To synthesize your own custom notes offline in the browser, choose **Local voice** to download the ~370 MB [Kokoro model and runtime](docs/showcase.md#spoken-replies) with no TTS API key required.

<br>

## Voice Isolator · Overlap &amp; Target-Speaker Isolation

In real meeting rooms, car cabins, or noisy offices, **overlapping speech** causes voiceprint verification to fail and leaks background speakers straight into the wrong person’s EverOS memory. EverOS Voiceprint now integrates open-source [VoxLock](https://github.com/arbazsiddiqui/voxlock) (Apache-2.0, 74 MB `int8` ONNX, 24 ms algorithmic latency, **0.30 RTF** on a single CPU thread): it reuses the 3 s reference clips already captured by `/api/enroll` to support **`auto`** (foreground isolation), **`target`** (frame-1 locking even on `<3 s` short commands), and **`multi`** (automatically splits a **0 dB overlapping recording** into separate clean tracks written to each speaker’s own `sender_id`).

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#release">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voxlock-isolator-en-v1.webp" width="960" alt="VoxLock Voice Isolator live A/B audio compare in macOS Safari showing 0 dB overlapping meeting audio split into clean Maya (0.773, 0.0% CER) and Jules (0.804, 0.0% CER) EverOS memories.">
  </a>
</p>

[**▶ Hear live A/B: 0 dB Meeting Overlap Splitting ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#release) &nbsp;·&nbsp; [**▶ Hear live A/B: +3 dB Cabin Crosstalk Lock ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#drive)

| Local Mandarin Benchmark (CAM++ + Paraformer ZH + VoxLock `int8`, 1 CPU thread) | No Isolation (Raw) | With VoxLock |
| --- | --- | --- |
| **0 dB Equal-Volume Meeting Overlap** (Maya + Jules) | ❌ Maya dropped (`0.254`), ASR garbled (`65.5%` CER) | ✅ **Split into both tracks**: Maya `0.773` (**0.0% CER**) + Jules `0.804` (**0.0% CER**) |
| **+3 dB Smart Cockpit Crosstalk** (21 °C vs 23 °C) | ❌ Misidentified passenger (`0.608`), 9 leaked n-grams | ✅ Locks driver `0.707` (0 leaks) &amp; extracts `-3 dB` passenger `0.731` (0 leaks) |
| **Short Command `1.87 s` (`< 3 s`) + 0 dB Noise** | ❌ Rejected (margin `0.043`); blind auto skips `< 3 s` | ✅ Reuses enrolled 3 s ref from frame 1: CAM++ **`0.751`** (margin `+0.651`) |
| **Clean Speech Regression (Quiet Room)** | CAM++ `0.810` | ✅ CAM++ **`0.813`**, verbatim ASR parity (`multi` fast-paths clean turns) |

```bash
# Enable optional Voice Isolator locally (zero impact when not installed)
.venv/bin/pip install -r requirements-voxlock.txt   # Windows: .venv\Scripts\pip install -r requirements-voxlock.txt
VOICE_ISOLATION=multi ./run.sh                      # off | auto | target | multi
```

<br>

## Five scenarios, five modalities, one memory layer

Real hardware does not share one interaction pattern. Shared rooms and shared cars rely on **voiceprint** to separate speakers; personal smart glasses capture **egocentric video keyframes** automatically without a spoken command; a signed-in laptop already knows who you are and tracks **cross-session workspace context**; a shared robot arm links **voiceprint to physical placement habits**. Five very different inputs, all converging on the same memory layer underneath.

Explore all five in the [full-screen 3D showcase](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en) on desktop or mobile (`1–5` switches scenes, `Space` plays/pauses, dragging any 3D canvas auto-dims the HUD; click any visual below to jump straight into that scene):

<table>
<tr>
<td width="42%" valign="middle">

### 01 · Voiceprint (Shared Mic)

**Modality**: Local speaker matching + `user_id` scoped recall

Two colleagues share a meeting microphone and ask “What did I agree to follow up on?” Maya recalls Android crash tracking, Jules recalls install-path verification, and an **unenrolled guest** skips search cleanly. Includes an interactive **VoxLock anti-overlap audio compare** showing 0 dB simultaneous speech split cleanly into both speakers’ memories.

[Launch full-screen ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#release) &nbsp;·&nbsp; [Hear VoxLock isolation ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#release)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#release">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-release-en-v5.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-release-en-anim-v1.webp" width="100%" alt="01 Voiceprint animated 3D meeting room cycling through Maya, Jules and an unenrolled guest with isolated EverOS recall.">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 02 · Smart Cockpit (Cabin State)

**Modality**: Driver voiceprint + climate &amp; route state

One family EV, two driver profiles. Speak naturally to restore Maya’s 21 °C ventilated seats + curved scenic AR-HUD, or Jules’s 23 °C fan 1 + expressway lane guidance. Optional **VoxLock target-speaker isolation** prevents passenger crosstalk from overwriting driver preferences.

[Launch full-screen ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#drive) &nbsp;·&nbsp; [Hear cabin isolation ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en&voxlock=1#drive)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#drive">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-drive-en-v6.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-drive-en-anim-v1.webp" width="100%" alt="02 Smart cockpit animated 3D scene switching between Maya's 21 C scenic AR-HUD and Jules's 23 C expressway guidance.">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 03 · Smart Glasses (POV Video)

**Modality**: Continuous first-person video — no voiceprint or manual photo

09:14 walk through the garage; 09:16 photorealistic first-person video runs frame-locked OCR on pillar `B2·18` and the East Elevator sign into EverOS; 14:30 projects a 3D holographic walking route right out of the AR lens. Click the top-right POV monitor to replay or expand to theater view, or attach your own MP4/WebM/photo.

[Launch full-screen ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#glasses)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#glasses">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-glasses-en-v7.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-glasses-en-anim-v1.webp" width="100%" alt="03 Smart glasses animated 3D scene: 09:14 garage walk-in, 09:16 frame-locked OCR on pillar B2-18, and 14:30 holographic AR walking route.">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 04 · Desktop PC (Gaming AI Co-Pilot)

**Modality**: Signed-in gaming rig — cross-day Boss tactics &amp; loadout memory

Log off at 23:40 after a Phase 2 raid wipe; launch the game the next evening at 20:15 and EverOS projects a **3D holographic Boss arena**, live Boss HP bar, weakpoint reticle, `[Q][E][R][F][SHIFT]` hotbar, and 0.8s flank-dodge vector directly out of the twin-fan CNC gaming chassis. Click the angled 3D loadout/radar wings to switch raids (Obsidian Colossus / Frostwolf Sanctum) or tune loadouts in the drawer.

[Launch full-screen ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#pc)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#pc">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-pc-en-v7.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-pc-en-anim-v2.webp" width="100%" alt="04 Desktop PC Gaming AI Co-Pilot animated 3D scene: twin-fan CNC gaming laptop projecting Boss HP bar, armored Obsidian Colossus, loadout & radar wings, and switching raids to Frostwolf Sanctum.">
    </picture>
  </a>
</td>
</tr>
<tr>
<td width="42%" valign="middle">

### 05 · Robot Arm (Spatial Handoff)

**Modality**: Voiceprint + physical bench placement habits

Two engineers share a robotic workcell. Switch Maya/Jules or click the left/right bench pads directly in 3D to watch the 60fps IK arm pick and place the specimen clear of the optical analyzer or next to the test fixture.

[Launch full-screen ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#robot)

</td>
<td width="58%" valign="middle">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#robot">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-robot-en-v6.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/series-robot-en-anim-v1.webp" width="100%" alt="05 Embodied robot arm animated 3D scene transferring a specimen along a parabolic IK path between Maya's left tray and Jules's right fixture.">
    </picture>
  </a>
</td>
</tr>
</table>

Open **How the result was found** at the bottom left of any scene to inspect the EverOS `add / flush / search` payloads (`sender_id` → `extracted` → `user_id`). Use each scene’s trial drawer to customize climate, upload a local video/photo, tune gaming loadouts, or rehearse arm transfers — trial edits stay in your current tab and are never uploaded.

| Experience | What runs &amp; data scope |
| --- | --- |
| [5 Full-Screen Scenes](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en) | Matches precomputed acoustic features in-browser against [recorded EverOS 1.8.0 traces](web/everos-traces.json), alongside procedural egocentric video and cross-session workspace replay. |
| [Try your voice (Studio)](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#studio) | Select a speaker or enroll up to three voices and test custom notes. On GitHub Pages, notes stay in page memory until reload. |
| [Local live EverOS](#quick-start) | One `uv run` command starts a real temporary EverOS 1.8.0 server for live write, extraction, and keyword search. Temp data clears on exit. |
| [Full voice room](#the-coffee-test) | Runs local CAM++ voiceprint and FunASR offline transcription connected to EverOS Cloud or a self-hosted server. |

> The standalone offline simulation page [web/devices.html](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html) remains available for importing live transcripts from the local voice room (see [Gallery](docs/gallery.md#four-devices-one-voice)). [Reproduce the runs](docs/showcase.md) · [Sample decision record](examples/decision.md)

<br>

## Quick start

Runs on **Windows, macOS and Linux**. Cloning gives you the full interactive codebase; demo media lives on GitHub Releases to keep git fast.

```bash
git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

### Option A · Live EverOS locally in 30 seconds (no model key needed)

With [uv](https://docs.astral.sh/uv/) installed:

```bash
uv run scripts/capture_showcase.py --serve
```

Open [http://127.0.0.1:8766/?lang=en#studio](http://127.0.0.1:8766/?lang=en#studio), save a preference for A and another for B, then ask both the same question against a live EverOS 1.8.0 instance. Press `Ctrl+C` to stop and clean up temporary data.

### Option B · Full local voice room (CAM++ + FunASR + persistent EverOS)

Install **Git**, **64-bit Python 3.11** (with `venv` and `pip`), and use **Chrome or Edge**. For Mandarin transcription, copy `.env.example` to `.env` and set `ASR_MODEL=paraformer-zh` (keep `ASR=on`).

| Operating system | Terminal | Start Voiceprint |
| --- | --- | --- |
| Windows x64 | PowerShell | `.\run.bat` |
| macOS on Apple silicon | Terminal | `./run.sh` |
| Linux x86-64 | Bash | `./run.sh` |

Open [http://127.0.0.1:8765](http://127.0.0.1:8765) and wait for **Voiceprint** and **Transcription** to finish loading. First launch creates `.venv`, installs CPU dependencies, fetches 3D-Speaker and caches ~2 GB of speech models; subsequent launches reuse the cache.

With **EverOS offline**, you can enroll voices, transcribe turns and draft local handoffs. To retrieve persistent history, [connect a backend](#where-your-data-goes). [Platform notes](docs/guide.md#platforms) · [Troubleshooting](docs/guide.md#troubleshooting) · [Enable VoxLock Voice Isolator](#voice-isolator--overlap--target-speaker-isolation)

<br>

## Reuse in your own project

Every core backend client and frontend engine in this repo is modular and build-step-free, ready to drop straight into your own app:

| Module | Dependencies | What it does | Drop-in usage |
| --- | --- | --- | --- |
| [`server/everos.py`](server/everos.py) | `requests` | Production EverOS v2 client for Cloud &amp; self-hosted (`add / flush / search / working / knowledge`) with strict receipt checks | `client = EverOS(base_url, api_key, "/api/v2", "app", "proj")` then `client.add(...)` / `client.search(user_id, query)` |
| [`server/voiceprint.py`](server/voiceprint.py) | `torch`, `torchaudio`, `3D-Speaker` | Local 192-dim CAM++ speaker embedding extractor + energy-gated VAD (`speech_region`) | `vp = Voiceprint(repo_dir, model_id); emb = vp.embed(wav_16k)` |
| [`server/isolator.py`](server/isolator.py) | `voxlock` (optional, Apache-2.0) | CPU ONNX target-speaker voice isolator + 3 s reference store + multi-speaker overlap splitting | `iso = VoiceIsolator(); clean, meta = iso.isolate(wav, sample=ref_3s)` |
| [`web/voice-engine.js`](web/voice-engine.js) + [`web/memory.js`](web/memory.js) | **Zero** (vanilla JS) | Browser acoustic feature extractor + threshold/margin cosine matcher and strict ownership filter | `VoiceprintEngine.extractVoiceprint(pcm, sr)` → `SpeakerMemory.match(emb, profiles)` |
| [`web/optical-stage.js`](web/optical-stage.js) + [`web/device-art.js`](web/device-art.js) | **Zero** (raw WebGL) | Volumetric light shafts, optical DoF bokeh, and normal-lit sculptural point-cloud engine (3-speaker room + 4 device worlds) | `OpticalStage.createRoomStage(canvas, labelsEl)` or `deviceArt(canvas, null, {onPick})` |
| [`web/pov-video.js`](web/pov-video.js) | **Zero** (Canvas 2D) | First-person garage video stream + OCR lock reticle + local MP4/WebM/photo switcher | `PovVideo.createPovPlayer(canvas, {video, img})` |

```python
# Add speaker-isolated EverOS memory to any Python backend in 5 lines
from server.everos import EverOS

everos = EverOS("http://127.0.0.1:8000", "", "/api/v2", "my_app", "default")
everos.add("room__001", "001", "Maya", "Set cabin to 21 C and avoid highways.", 1765876200000)
everos.flush("room__001")
hits = everos.search("001", "What are my driving settings?", top_k=3)
```

<br>

## A release review

**Should the Android rollout go beyond 10%?** Jules reports a **0.7%** crash rate, while team policy requires **below 0.5% for 24 hours**. Maya holds the rollout and Priya takes the next shift.

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=en">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-en-v3.webp">
      <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-en-anim-v1.webp" width="960" alt="Animated project handoff view switching from In session to After extraction, expanding episodic facts, and cycling through Maya, Jules and Priya in the 3D room.">
    </picture>
  </a>
</p>

- **Who said what**: Click Maya, Jules, or Priya’s turn to illuminate that speaker in the 3D room with their EverOS user ID.
- **In session → After extraction**: Flip the timeline toggle to compare buffered conversation lines against extracted episodes, atomic facts (0.7% crash rate), and personal profiles.
- **Cite and export**: Inspect team release policy and prior agent cases, cite a rule straight into the editable decision draft, and download a clean Markdown handoff.

[**Try bilingual handoff live ↗**](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=en) · [Walkthrough](docs/handoff.md#try-the-example) · [Sample decision record](examples/decision.md) · [Watch video](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/handoff.mp4)

<br>

## The coffee test

Once you run the local voice room and [connect EverOS Cloud or Open Source](#where-your-data-goes), two people can share one microphone and verify CAM++ voiceprint + FunASR transcription + isolated recall + spoken answers end to end.

**[Watch the 27 s Mandarin walkthrough](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/voice-replies-zh.mp4)** &nbsp; Lin says she likes hot lattes; Zhou prefers iced Americanos. At **0:08**, see [both transcripts](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/saved-to-everos.webp) stored under separate speaker IDs; at **0:11**, hear each speaker ask the same question and get their own reply.

1. **Enroll voices**: Expand **Enroll / Upload audio** and record 3–8 s for Lin Yue (`001`) and Zhou Yan (`002`).
2. **Remember two preferences**: Choose **Remember**, select **Start listening**, and have each person state their order (with consent and a brief pause between speakers).
3. **Extract once, ask twice**: Click **Extract memories**, switch to **Ask** with **Voice on**, and ask “What is my favorite coffee?”

<details>
<summary><strong>Spoken replies, optional reply LLM, and WAV file tips</strong></summary>

- **Spoken replies &amp; barge-in**: **Ask** reads the top match aloud using a local voice; **Remember** stays quiet. With echo cancellation active, interrupt by speaking or press `Esc` / **Stop reply**. Short follow-ups from the same speaker within 90 s automatically carry the previous question.
- **Optional reply model**: Only EverOS is needed for summary readback. To synthesize natural answers across multiple memories, point `.env` at any Chat Completions endpoint (e.g. local Ollama) and restart:

```dotenv
REPLY_BASE_URL=http://127.0.0.1:11434/v1
REPLY_MODEL=your_model_name
REPLY_API_KEY=
```

- **Inspecting traces &amp; WAV files**: Expand **EverOS request** after each turn to verify `sender_id` on Remember and `user_id` on Ask. Enrollment WAVs need at least 3 s total (≥1.5 s active speech). Distinct new voices in Remember create temporary guests that can later be bound via **Claim**. [Step-by-step GIF guide in Gallery](docs/gallery.md#in-the-app) · [Local API](docs/guide.md#local-api)

</details>

<br>

## Where your data goes

<a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.webp">
  <picture>
    <source media="(max-width: 680px) and (prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-mobile.webp">
    <source media="(max-width: 680px)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-mobile.gif">
    <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.webp">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.gif" width="100%" alt="Lin Yue’s voice is matched and transcribed locally. Remember sends the transcript with sender_id 001 to either EverOS Cloud or a self-hosted server. Ask uses user_id 001 and returns memory excerpts.">
  </picture>
</a>

Raw audio and voice embeddings stay on your machine. **Choose one destination** for new memory requests:

| Mode | Where the text goes | How recall works |
| --- | --- | --- |
| **Local preview** | Stays in `data/registry.json` | Inspect the request payload with no remote search. |
| **[EverOS Cloud](docs/data-flow.md#everos-cloud)** | Sent to `api.evermind.ai` using your Cloud key | Hybrid search combining keywords and embeddings. |
| **[EverOS Open Source](docs/data-flow.md#everos-open-source)** | Sent to your self-hosted server (local Markdown store) | Keyword search out of the box; hybrid search with embeddings configured. |

<details>
<summary><strong>Connect EverOS Cloud</strong></summary>

Create a key in the [EverOS console](https://everos.evermind.ai) (use a dedicated test project), stop Voiceprint and edit `.env` locally (keep keys out of Git):

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_KEY=your_cloud_key_here
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

Restart Voiceprint and reload the page. [Check your first Cloud write](docs/data-flow.md#follow-one-turn).

</details>

<details>
<summary><strong>Connect EverOS Open Source</strong></summary>

Start the [open-source server](docs/data-flow.md#everos-open-source) in a separate **Python 3.12** environment, verify [its health endpoint](http://127.0.0.1:8000/health), and edit Voiceprint’s `.env`:

```dotenv
EVEROS_BASE_URL=http://127.0.0.1:8000
EVEROS_API_KEY=
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

Restart Voiceprint and reload the page. Extraction model credentials live on the EverOS server; leave `EVEROS_API_KEY` empty for loopback.

</details>

### From speech to a handoff

| When you… | What happens |
| --- | --- |
| **Remember** | A local voice match selects the speaker ID; EverOS buffers the transcript as session working memory. |
| **Extract memories** | EverOS turns conversation turns into episodes and atomic facts, updating that speaker’s profile. |
| **Ask** | A fresh voice match scopes search by `user_id`, displays evidence, and optionally speaks the answer. |
| **Open handoff → Find context** | Aggregates working memory, personal history, shared knowledge topics, and past agent cases/skills. |
| **Review handoff** | Check evidence, cite a policy, and download your approved Markdown decision record (no remote writes). |

Ordinary speech never becomes team policy or an agent skill automatically. [Storage by deployment](docs/handoff.md#storage-by-deployment) · [Connect shared sources](docs/handoff.md#connect-shared-sources)

<br>

## Privacy and limits

Keep this prototype on loopback — it has no sign-in or access control. Voice matching can err during overlapping speech and is **for routing turns, not authentication**. Ambiguous matches automatically skip writes, searches, and voiceprint updates.

**Remove** and **Clear** affect local records only. [Review storage, guest migration and deletion](docs/data-flow.md#storage-and-deletion) before using real conversations.

[Configuration](docs/guide.md#configuration) · [Run the tests](docs/guide.md#tests) · [Implementation and verification](docs/data-flow.md#verification) · [Contributing](CONTRIBUTING.md)

<br>

## Acknowledgements

Thank you to the speech researchers at **Alibaba** and the open-source community for making local speaker recognition and offline ASR accessible:

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) ([Yafeng Chen et al., *3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971); [Hui Wang et al., *CAM++*, Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html))
- [FunASR](https://github.com/modelscope/FunASR) ([Zhifu Gao et al., *FunASR*](https://arxiv.org/abs/2305.11013)) and [ModelScope](https://github.com/modelscope/modelscope) for hosting [CAM++](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) and [Paraformer](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020)
- [EverMind’s EverOS](https://github.com/EverMind-AI/EverOS) for memory storage, extraction and retrieval; powered locally by [PyTorch](https://github.com/pytorch/pytorch), [TorchAudio](https://github.com/pytorch/audio) and [FastAPI](https://github.com/fastapi/fastapi)

The monochrome optical particle aesthetic takes visual inspiration from the pin-display sequences in *Man of Steel* (2013). The zero-dependency WebGL engine ([`web/optical-stage.js`](web/optical-stage.js), [`web/device-art.js`](web/device-art.js), [`web/room.js`](web/room.js)) is original to this project.

<br>

## License

[MIT](LICENSE) © 2026 Elliot Chen. Third-party code, model weights and hosted services remain subject to their own terms. See [upstream sources and licenses](docs/guide.md#upstream-sources).
