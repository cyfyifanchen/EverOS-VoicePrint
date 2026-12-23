<h1 align="center">EverOS Voiceprint</h1>

<p align="center">
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <strong>English</strong>
</p>

<p align="center">
  <strong>One microphone, many voices.</strong><br>
  Recognize each speaker locally, retrieve their memories by EverOS ID and answer aloud.
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en"><strong>Live preview ↗</strong></a> &nbsp;·&nbsp;
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en"><strong>5 full-screen scenes ↗</strong></a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#reuse-in-your-own-project">Reuse modules</a> &nbsp;·&nbsp;
  <a href="#a-release-review">Project handoff</a> &nbsp;·&nbsp;
  <a href="#where-your-data-goes">Data flow</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">Gallery</a>
</p>

<p align="center">
  <a href="https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/voiceprint-room-en-v3.webp" width="960" alt="Lin Yue, Zhou Yan and Xiaoman standing in the full-screen optical particle voice room.">
  </a>
</p>

[**Open the 3D particle room**](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en) · [**5 full-screen edge scenes**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en) · [Project handoff](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html?example=1&lang=en) · [Offline devices](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html)

Choose **Ask all 3 the same question** to hear three drink preferences. The room matches features from synthetic Mandarin clips and replays [recorded EverOS results](web/room-traces.json). Personal voice and keyboard trials use temporary browser storage. Optional dictation may send audio to the browser’s speech provider.

Preset replies use short audio clips generated with [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS). Serena speaks Mandarin and Aiden speaks English. To hear a custom note, choose **Local voice** to download the [Kokoro model and runtime](docs/showcase.md#spoken-replies) (about 370 MB). The browser synthesizes the text locally without a TTS API key.

## Five full-screen edge memory scenes

In the [five full-screen edge scenes](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en), each device uses the sensory modality that fits its real-world context: voiceprint isolation for shared hardware, first-person video keyframes for personal AR glasses, and cross-session workspace continuity for a personal workstation. Press `1–5` to switch scenes, `Space` to play, and drag any 3D canvas to orbit with auto-dimming HUD.

| Full-screen scene | Real-world modality | End-to-end memory loop |
| --- | --- | --- |
| [**01 Voiceprint**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#release) | Shared mic · Voiceprint | Same question (“What did I agree to follow up on?”) → Maya recalls Android crash tracking, Jules recalls install-path comparison, Guest skips search |
| [**02 Shared car**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#drive) | Voiceprint + Cabin state | Shared family EV → Maya restores 21 °C ventilated seats + scenic HUD route; Jules restores 23 °C fan 1 + expressway HUD |
| [**03 Smart glasses**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#glasses) | Egocentric video · Multimodal | No voiceprint needed → 09:14 drive-in, 09:16 OCR locks `B2·18` + East Elevator into EverOS, 14:30 projects 3D AR walking path (supports local MP4/WebM/photo upload) |
| [**04 PC**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#pc) | Workspace context · Cross-session | Signed-in personal laptop → Yesterday 18:40 writes Slide 06 + open task; Today 09:30 pulls Slide 06 into focus (click 3D slides directly to switch) |
| [**05 Robot arm**](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#robot) | Voiceprint + Spatial handoff | Shared lab bench → Switch Maya/Jules or click left/right trays directly in 3D to watch the 60fps IK arm transfer the part |

Open **How the result was found** to inspect the recorded EverOS 1.8.0 `add`, `flush`, and `search` payloads (`sender_id` → `extracted` → `user_id`). Use each scene’s trial drawer to customize settings or upload a local video/photo — trial edits stay in your current tab and are never uploaded.

| Experience | What runs |
| --- | --- |
| [Sample replay](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en) | The browser matches precomputed acoustic features from synthetic Mandarin clips. It selects [recorded requests and responses](web/everos-traces.json) from EverOS Open Source 1.8.0. The script supplies the text, with verbatim summaries. |
| [Try your voice](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#studio) | Select a speaker or enroll up to three voices, review the text and submit it. On GitHub Pages the notes stay in page memory until reload. Optional dictation may send audio to the browser’s speech provider. |
| [Local live trial](#quick-start) | Use the same UI with a temporary EverOS server. It writes, extracts and searches your own notes using verbatim summaries and keyword search. No model key is needed. |
| [Full voice room](#the-coffee-test) | CAM++ and FunASR run on your computer. Connect EverOS Cloud or a self-hosted server for persistent memory. |

[Reproduce the runs](docs/showcase.md) · [Sample decision record](examples/decision.md)

## A release review

**Should the Android rollout go beyond 10%?** Jules reports a crash rate of **0.7%**. The team requires **less than 0.5% for 24 hours**. Maya pauses the rollout. Priya takes the next shift.

<table>
<tr>
<td width="50%" valign="middle">

### Who said what?

As Maya, Jules and Priya take turns, the room lights up the speaker and pairs each transcript with their EverOS ID.

[Run a meeting](docs/handoff.md#use-your-own-meeting)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/meeting.gif" width="100%" alt="The active speaker switches from Maya to Jules to Priya as three statements appear with separate IDs."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### What did Jules report?

Switch from **In session** to **After extraction**. Open Jules’s episode to find the 0.7% crash rate he reported.

[Trace the memory](docs/handoff.md#where-the-evidence-comes-from)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory.gif" width="100%" alt="Compare Jules’s session buffer with the extracted episode and its supporting fact."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### What should Priya test?

An agent caught the last crash on a clean install. Cite the policy and export Priya’s next test and review time as Markdown.

[Read the decision](examples/decision.md)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/decision.gif" width="100%" alt="Cite the Android policy in the handoff, review Priya’s next check and download the Markdown record."></picture></a>
</td>
</tr>
</table>

The desktop preview and clips show the app with fictional data. The timeline illustrates one possible extraction.

[Try live preview ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/handoff.html) · [Walkthrough](docs/handoff.md#try-the-example) · [Video](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/handoff.mp4) · [Full animation](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff.gif)

<br>

## Quick start

EverOS Voiceprint runs on **Windows, macOS and Linux**. The clone includes the interactive examples. [Screenshots and videos](docs/gallery.md) stay on GitHub Releases.

```bash
git clone --depth 1 https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

**Try live EverOS locally.** With [uv](https://docs.astral.sh/uv/) installed, run this command in the repository.

```bash
uv run scripts/capture_showcase.py --serve
```

Open [the local trial](http://127.0.0.1:8766/?lang=en#studio). Save one preference for A and another for B. Ask the same question with both. Only this tab’s **Try your voice** view uses live EverOS. The five sample scenes still replay the published traces. Stop with Ctrl+C to remove the temporary store. Use the full voice room below for offline transcription and persistent storage.

**Run the voice room.** Install **Git** and **64-bit Python 3.11** with `venv` and pip. Use **Chrome or Edge** with a microphone or a single-speaker WAV file.

| Operating system | Terminal | Start Voiceprint |
| --- | --- | --- |
| Windows x64 | PowerShell | `.\run.bat` |
| macOS on Apple silicon | Terminal | `./run.sh` |
| Linux x86-64 | Bash | `./run.sh` |

Open [127.0.0.1:8765](http://127.0.0.1:8765) and wait for **Voiceprint** and **Transcription** to finish loading. Use `Ctrl+C` to stop the service.

**First launch** creates `.venv` and a missing `.env`, installs CPU dependencies, fetches 3D-Speaker and downloads roughly 2 GB of speech models. Later launches reuse the local environment and cached models.

With **EverOS offline**, you can enroll voices, transcribe turns and draft a local handoff. To retrieve real history, [connect a backend](#where-your-data-goes). See [how to run a meeting](docs/handoff.md#use-your-own-meeting) or start with [two voices and a microphone](#the-coffee-test).

[Platform notes and checks](docs/guide.md#platforms) · [Choose a Python version](docs/guide.md#setup) · [Troubleshooting](docs/guide.md#troubleshooting)

<br>

## Reuse in your own project

Every core backend client and frontend engine in this repo is modular and build-step-free, ready to drop straight into your own app:

| Module | Dependencies | What it does | Drop-in usage |
| --- | --- | --- | --- |
| [`server/everos.py`](server/everos.py) | `requests` | Production EverOS v2 client for Cloud & self-hosted (`add / flush / search / working / knowledge`) with strict receipt checks | `client = EverOS(base_url, api_key, "/api/v2", "app", "proj")` then `client.add(...)` / `client.search(user_id, query)` |
| [`server/voiceprint.py`](server/voiceprint.py) | `torch`, `torchaudio`, `3D-Speaker` | Local 192-dim CAM++ speaker embedding extractor + energy-gated VAD (`speech_region`) | `vp = Voiceprint(repo_dir, model_id); emb = vp.embed(wav_16k)` |
| [`web/voice-engine.js`](web/voice-engine.js) + [`web/memory.js`](web/memory.js) | **Zero** (vanilla JS) | Browser acoustic feature extractor + threshold/margin cosine matcher and strict ownership filter | `VoiceprintEngine.extractVoiceprint(pcm, sr)` → `SpeakerMemory.match(emb, profiles)` |
| [`web/optical-stage.js`](web/optical-stage.js) + [`web/device-art.js`](web/device-art.js) | **Zero** (raw WebGL) | Volumetric light shafts, optical DoF bokeh, and normal-lit sculptural point-cloud engine (3-speaker room + 4 device worlds) | `OpticalStage.createRoomStage(canvas, labelsEl)` or `deviceArt(canvas, onPick)` |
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

## The coffee test

Two people share a microphone and ask the same question. Start with [Cloud or Open Source](#where-your-data-goes) for recall. Get everyone’s permission to record. Speak one at a time, with a short pause between turns.

**[Watch EverOS save and recall two coffee orders · 27 s · Mandarin audio](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/voice-replies-zh.mp4)** &nbsp; Lin says she likes hot lattes. Zhou prefers iced Americanos. At **0:08**, see [both transcripts](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/saved-to-everos.webp) saved under separate speaker IDs. At **0:11**, listen as they ask the same question.

The Mandarin video uses synthetic voices and [recorded writes and searches](docs/data-flow.md#verification) from EverOS Open Source. A local test extractor kept each transcript verbatim. The GIFs below use simulated input and responses to show the same two orders in English.

<table>
<tr>
<td width="50%" valign="middle">

### 1. Enroll a voice

Open **Enroll / Upload audio**. Enter Lin Yue and ID `001`. Select **Record 8 s** and speak naturally. The sample sentence is optional. Repeat for Zhou Yan with ID `002`.

[How guest profiles work](docs/guide.md#guest-profiles)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/enroll.gif" width="100%" alt="Enroll Lin Yue with ID 001 and confirm the new voiceprint."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 2. Remember two preferences

Choose **Remember** and **Start listening**. Lin says “My favorite coffee is a hot latte.” Zhou says “My favorite coffee is an iced Americano.”

[Check each write](docs/data-flow.md#follow-one-turn)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/remember.gif" width="100%" alt="Lin and Zhou take turns. Their coffee preferences appear on separate cards."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### 3. Extract once, then ask twice

Select **Extract memories**. Once indexing finishes, switch to **Ask** with **Voice on**. Both speakers ask “What is my favorite coffee?” Listen for two different answers.

[Compare the results](docs/data-flow.md#verification)

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/ask.gif" width="100%" alt="The same question retrieves a hot latte for Lin and an iced Americano for Zhou."></picture></a>
</td>
</tr>
</table>

Allow microphone access when prompted. The app checks for new memories five seconds after you select **Extract memories**. If indexing is still running, wait and select **Refresh**.

### Spoken replies

**Ask** speaks the top matching memory using a local English or Mandarin voice. Simple preferences become short replies. Other results are read as excerpts. With a successful search but no match, you’ll hear “I don’t have that memory yet.” **Remember** stays silent.

- Leave the mic on for another question. With echo cancellation active, you can interrupt by speaking. **Stop reply** or **Esc** stops playback and keeps listening. **Replay** repeats the answer. Click **Voice on** to mute automatic replies.
- If playback is unavailable, read the answer on screen. Install a local voice for the answer’s language, reopen the browser and try again. In a shared room, use headphones or mute replies before asking about personal details.
- No additional key is needed for readback. To generate a conversational answer from several memories, [connect an optional reply model](docs/guide.md#reply-model). The model receives the question, limited follow-up context and up to three matching summaries. **Voice off** mutes audio only.

Check **EverOS request** after each turn. In **Remember**, `messages[0].sender_id` should change from `001` to `002`. The `accumulated` response confirms receipt. Extraction may still be pending. In **Ask**, look for the corresponding `user_id` on each search. Questions do not become new preferences. Select **Stop listening** to release the microphone.

<details>
<summary><strong>Audio files, guests and search tips</strong></summary>

- For enrollment, upload a WAV with at least 3 seconds of audio and 1.5 seconds of speech. For a conversation, use **Upload a WAV for one turn** with one speaker per file.
- A sufficiently distinct voice can get a temporary profile in **Remember**. Use **Claim** to link it to a permanent ID.
- Both statements contain “coffee” for keyword search. With Cloud hybrid search, try “What’s my usual order?”
- The GIFs shorten recording and indexing time. [Try five speakers](docs/gallery.md#motion-studies) · [Local API](docs/guide.md#local-api)

</details>

<br>

## Four devices, one voice

This standalone version retains transcript import from the local room and the mug placement example. It pairs a manually selected speaker with a device setting, photo, slide or gesture. They do not call EverOS or control hardware.

[Watch the standalone simulations · 42 seconds](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/devices.mp4)

Try the [standalone simulations ↗](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html) in your browser (no install needed), open [web/devices.html](web/devices.html) offline after cloning, or choose [Device demos ↗](http://127.0.0.1:8765/devices) in the running app. Pick a temperature for **Maya** (`001`), then select **Remember** and **Recall**. Switch to **Jules** (`002`) and try a different temperature. Same question, two answers.

<details>
<summary>Explore all four simulations</summary>

<table>
<tr>
<td width="50%" valign="middle">

### Smart cockpit

*“I like it like this.”*

Maya taps the climate controls until the cabin feels right. The cockpit pairs her words with the temperature on the display. When Jules takes the wheel, he can recall his own setting.

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-cockpit.gif" width="100%" alt="The smart cockpit recalls 19 °C for Maya and 23 °C for Jules on the same center display."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Smart glasses

*“Remember where I parked.”*

Choose the level and space shown on the parking sign. You can pair a photo with that label by hand and pull up both on the way back.

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-glasses.gif" width="100%" alt="The smart glasses demo recalls the parking level and space saved for this speaker."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### On a PC

*“Let’s pick this up tomorrow.”*

Save the open presentation and the current slide together. The next morning, ask where you left off.

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-pc.gif" width="100%" alt="A presenter finds the slide they were reviewing the day before."></picture></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### A robotic arm

*“My mug goes here.”*

Point to the left, middle or right of the desk. Preview where the arm would place your mug the next time you ask.

</td>
<td width="50%" valign="middle">
  <a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.gif"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.webp"><img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/device-robot.gif" width="100%" alt="A pointing gesture marks a spot on the desk for the speaker’s mug."></picture></a>
</td>
</tr>
</table>

</details>

The device inputs are simulated. Each speaker has one memory per device in this tab. Reload or reset to clear them. The demo never writes to EverOS or controls hardware.

**Try your own words.** In the running app, use **Remember** in the voice room with a named speaker. Then select **Use a room transcript** in the device demo. The demo reads the local room and pairs the selected transcript with a device setting. The [voice room’s usual data flow](#where-your-data-goes) still applies to the original recording.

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

Audio and voice embeddings stay on the computer running Voiceprint. The local registry also contains IDs and transcripts, including questions. **Choose one destination** for new memory requests.

| Mode | Where the text goes | How recall works |
| --- | --- | --- |
| **Local preview** | Stays in `data/registry.json` | Inspect the request. There is no remote search. |
| **[EverOS Cloud](docs/data-flow.md#everos-cloud)** | Voiceprint sends text and metadata to `api.evermind.ai` with your Cloud key. | Hybrid search combines keywords and embeddings. |
| **[EverOS Open Source](docs/data-flow.md#everos-open-source)** | Voiceprint calls your server. EverOS writes local Markdown and may send text to your configured model provider. | Keyword search works with the basic setup. Enable embeddings for hybrid search. |

<details>
<summary><strong>Connect EverOS Cloud</strong></summary>

Create a key in the [EverOS console](https://everos.evermind.ai). Stop Voiceprint and edit its generated `.env`. Use a dedicated test project. Replace the placeholder locally and keep the key out of Git.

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

Start the [open-source server](docs/data-flow.md#everos-open-source) in a separate **Python 3.12** environment. Keep it running. Check [its health endpoint](http://127.0.0.1:8000/health), then edit Voiceprint’s `.env` in the other terminal.

```dotenv
EVEROS_BASE_URL=http://127.0.0.1:8000
EVEROS_API_KEY=
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
```

Restart Voiceprint and reload the page. Put memory extraction credentials in the **EverOS server’s** configuration. Leave `EVEROS_API_KEY` empty for the default loopback server.

</details>

Check the destination at the top right and verify a response under **EverOS request**. Connecting does not automatically upload earlier local turns.

### From speech to a handoff

| When you… | What happens |
| --- | --- |
| **Remember** | A local voice match selects the speaker ID. EverOS can buffer the transcript as working memory in that session. |
| **Extract memories** | EverOS can turn a conversation into an episode, pull out facts and update that person’s profile. Indexing can take longer. |
| **Ask** | A fresh voice match selects the user ID. Voiceprint presents the answer and its sources, then reads it aloud if enabled. |
| **Open handoff → Find context** | Search current working memory and that speaker’s history. Optionally look up shared knowledge and the agent’s past cases and skills using a topic you enter. |
| **Review handoff** | Check the evidence, cite a document and save the fields you approve as Markdown. The handoff performs no remote writes. |

Ordinary speech never becomes a team policy or an agent run by itself. [See which records live where](docs/handoff.md#where-the-evidence-comes-from) · [Connect a library and an agent](docs/handoff.md#connect-shared-sources)

<br>

## Privacy and limits

Keep this prototype on loopback. It has no sign-in or access control. A voice match can be wrong, particularly during overlapping speech. Use it to route turns, never to authenticate a person. Ambiguous matches skip writing, searching and voiceprint updates.

**Remove** and **Clear** affect local records only. [Review storage, guest migration and deletion](docs/data-flow.md#storage-and-deletion) before using real conversations. For Mandarin transcription, set `ASR_MODEL=paraformer-zh` in `.env` and restart.

[Configuration](docs/guide.md#configuration) · [Run the tests](docs/guide.md#tests) · [Implementation and verification](docs/data-flow.md#verification) · [Contributing](CONTRIBUTING.md)

<br>

## Acknowledgements

Thank you to the speech researchers at **Alibaba** and to the open-source contributors who made it possible to run both speech models locally.

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) provides the speaker toolkit. See [Yafeng Chen et al., *3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971) and [Hui Wang et al., *CAM++*, Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html).
- [FunASR](https://github.com/modelscope/FunASR) provides speech transcription. See [Zhifu Gao et al., *FunASR*](https://arxiv.org/abs/2305.11013). [ModelScope](https://github.com/modelscope/modelscope) distributes the [CAM++ speaker model](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) and [English Paraformer model](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020).
- [EverMind’s EverOS](https://github.com/EverMind-AI/EverOS) provides memory storage, extraction and retrieval. [PyTorch](https://github.com/pytorch/pytorch), [TorchAudio](https://github.com/pytorch/audio) and [FastAPI](https://github.com/fastapi/fastapi) power the local service.

The monochrome particle room takes visual inspiration from the moving pin displays in *Man of Steel* (2013). The [WebGL scene](web/room.js) is original to this project.

<br>

## License

[MIT](LICENSE) © 2026 Elliot Chen. Third-party code, model weights and hosted services remain subject to their own terms. See [upstream sources and licenses](docs/guide.md#upstream-sources).
