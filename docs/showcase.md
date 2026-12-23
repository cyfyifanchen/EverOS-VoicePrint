# How the Voiceprint showcase works

[Voiceprint](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#release) · [Shared car](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#drive) · [Smart glasses](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#glasses) · [PC](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#pc) · [Robot arm](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#robot) · [Try your voice](https://cyfyifanchen.github.io/EverOS-VoicePrint/showcase.html?lang=en#studio)

## Run the demo in a meeting

1. Start with **Voiceprint**. Play Maya’s question and her original statement. Switch to Jules and compare their responsibilities. The handoff opens a separate fictional meeting with sources and a Markdown export.
2. Expand **How the result was found**. Follow the sender into the write request, the session into extraction and the user ID into keyword search. The result includes the original summary and episode ID.
3. Select **Guest**. The voice falls below the match threshold. The UI clears the previous evidence and skips the memory lookup.
4. Open a device. Play the two questions, then try a change using the controls below. Drag the model to rotate it. Arrow keys rotate the focused model and Home restores its initial angle.

| Scene | Recorded return values | Hands-on check |
| --- | --- | --- |
| Shared car | 21 °C and avoid highways vs. 23 °C and prefer highways | Set the temperature, airflow and route. Save, switch drivers and recall the settings. |
| Smart glasses | B2 space 18 by the east elevator vs. B3 space 26 by the west elevator | Pick a floor, space and elevator. Optionally attach a parking photo. Return to the original speaker and check the photo. |
| PC | Slide 6 and a crash-rate check vs. slide 8 and a rollback owner | Read the sample deck, bookmark slide 7 and reopen it. |
| Robot arm | Left tray vs. right tray | Preview a pick and release, change the destination and run the transfer again. Reduced motion shows the final position. |

The interactive controls use manual speaker selection. Edits and photos stay in page memory by speaker and device. **Clear** resets just that record. Reloading removes all edits. **Back to replay** restores the published result. These simulations send no commands to physical devices.

The public GitHub Pages site serves static files. It runs voice comparison locally and selects the corresponding [recorded EverOS calls](../web/everos-traces.json). Both sample speakers, the guest and every transcript are synthetic. The records and acoustic features are public. Switching speakers demonstrates routing, not access control. Never put personal data, a shared key or a private recording in these fixtures.

## What actually ran

| Stage | Implementation |
| --- | --- |
| Voice input | [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) (Apache-2.0, rendered via [`scripts/render_showcase_audio.py`](../scripts/render_showcase_audio.py) on Apple Silicon with the 8-bit MLX checkpoint) synthesized all 27 Mandarin clips (`showcase-v2-*.mp3`). Speakers `Serena` (Maya) and `Dylan` (Jules) each have a separate enrollment, five statements and five questions; `Uncle_Fu` is an unenrolled guest control. English captions translate the Mandarin samples. |
| Matching | The browser compares [precomputed features](../web/samples.json) from the MP3s using [the same matcher](../web/memory.js) as the microphone. The question and original statement must match the same reference. The top cosine similarity must reach 0.90 and lead by 0.045. These demonstration settings do not measure real-world accuracy. |
| Write and extraction | The [capture script](../scripts/capture_showcase.py) submits the scripts as text. It uses EverOS Open Source 1.8.0 with an extraction adapter that copies the original text as the summary. No ASR, generative model, embedding provider or reranker takes part in the recording. |
| Recall | EverOS stores all five topics for both speakers in the same project before any question is submitted. Each search uses a user ID, a keyword query and a limit of one. The capture fails on a missing, wrong-topic or wrong-owner result. The page formats the summary and exposes the original request and response. |
| Other examples | The [standalone device page](https://cyfyifanchen.github.io/EverOS-VoicePrint/web/devices.html) supports imported transcripts from the voice room. The [handoff](handoff.md) shows fictional sources and exports a real local Markdown file. Neither online example writes to EverOS or controls hardware. |

## Try custom inputs

On the public **Try your voice** page, select A and save a note. Repeat with B, then ask the same question under A, B and C. Use a shared keyword. C starts empty. Browser search uses word overlap and a small bilingual topic dictionary, with the newest record winning ties.

For voice routing, get consent first. Enroll A and B one at a time, then choose **Match voice**. Confirm the identified speaker and edit or supply the text before submitting. The browser analyzes microphone audio using MFCCs, pitch and spectral features. Optional browser dictation may send audio to a speech provider. It defaults to off. If dictation is unavailable, type the words. A failed match blocks submission until you retry or explicitly select a speaker. For entirely local speech processing use the [full voice room](../README.en.md#quick-start).

Reloading clears the public trial. Only **Use in device demos** transfers the last saved text and speaker label via session storage. The devices page consumes that transfer once. It ignores transfers older than one minute.

## Run live EverOS without a model key

With [uv](https://docs.astral.sh/uv/) installed, run this from the repository root.

```bash
uv run scripts/capture_showcase.py --serve
```

Open [the local trial](http://127.0.0.1:8766/?lang=en#studio). The command uses an isolated Python 3.12 environment and serves the same interface with the EverOS HTTP API on loopback. The trial now sends confirmed text to this server and waits for indexing. Use the browser Network panel to inspect `/api/v2/memory/add`, `/flush` and `/search`. The example tabs still use recorded data.

The server uses a temporary directory and the verbatim extraction adapter. Each page starts a new set of speaker IDs. Clearing the trial rotates the IDs. Old notes remain on disk until normal shutdown with Ctrl+C. The API has no login. Keep it on loopback and use synthetic test inputs. For durable storage or neural speaker identification, use [the full setup](data-flow.md).

## Reproduce the fixtures

```bash
uv run scripts/capture_showcase.py
node scripts/sample_features.cjs
node --test tests/showcase.test.cjs tests/voice-engine.test.cjs
```

The first command exercises EverOS through its in-process ASGI API and replaces the trace JSON. Request IDs, timestamps and scores may vary. The second uses FFmpeg to decode all 27 public [release clips](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/tag/docs-media-v2) at 16 kHz and rebuild the features and waveform envelopes. You can pass a directory containing the original showcase MP3s. Feature values can vary slightly with the decoder. No personal audio is needed.

## Three-speaker particle room

The [original room](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en) uses its own [recorded calls](../web/room-traces.json) and [voice features](../web/room-samples.json). Each speaker has a synthetic enrollment clip, statement and question. The Mandarin question is short, so the capture script adds the shared topic 饮品偏好 to each statement and query before keyword indexing. English text translates these examples. Keyboard input and microphone trials in the room use local notes. The JSON panel identifies whether the result came from the page or from a recording.

To reproduce the room data, use the same tools with the room flag.

```bash
uv run scripts/capture_showcase.py --room
node scripts/sample_features.cjs --room
```

## Spoken replies

The public particle room and **Try your voice** use [a bilingual reply script](../web/answer-voice.js). An exact match with a preset note selects a short MP3. The particle room also has a spoken no-match response. Speaker IDs and keywords alone never select a clip. The original synthetic **inputs** used for voice matching and the EverOS traces are independent of these replies.

- [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) (Apache-2.0) generated the preset answers with Serena for Mandarin and Aiden for English. The [release](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/tag/docs-media-v2) hosts the MP3s. The page waits for each answer to finish before advancing. If playback fails, use the retry button next to the text.
- For other text, the first click on **Local voice** fetches [Kokoro v1.1](https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX) from Hugging Face and the [browser runtime](https://github.com/uzen-zone/kokoro-js) from jsDelivr. Allow about 370 MB and enough memory to run the FP32 model. A web worker synthesizes the note locally using zf_024 or af_maple. The TTS code sends no note text to a speech service. Optional microphone dictation is separate. Subsequent readings reuse the loaded model in this page. Cancelling a download or synthesis stops its worker. On failure, the answer remains readable.

To regenerate the preset audio on Apple Silicon, install uv, Node.js and FFmpeg and run either command below. The [8-bit MLX checkpoint](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit) downloads on first use. Listen to all outputs before publishing. Use new versioned release filenames for changed recordings.

```bash
uv run scripts/render_replies.py docs/media/replies
uv run scripts/render_showcase_audio.py docs/media/showcase
```
