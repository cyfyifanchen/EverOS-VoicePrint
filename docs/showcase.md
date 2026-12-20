# How the Voiceprint showcase works

[Shared car](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en#drive) · [Release review](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en#release) · [Try your voice](https://cyfyifanchen.github.io/EverOS-VoicePrint/?lang=en#studio)

## Run the demo in a meeting

1. Play the question and statement for Maya. Her last drive used 21 °C and avoided highways. Switch to Jules. He asked the same question but preferred 23 °C and highways.
2. Expand **How the result was found**. Follow the sender into the write request, the session into extraction, and the user ID into keyword search. The result includes the original summary and episode ID.
3. Select **Guest**. The voice falls below the match threshold. The UI clears the previous evidence and skips the memory lookup.
4. Open **Release review**. Maya tracks crash rates. Jules compares Android 14 installation paths. Open the handoff example, cite the team policy and export a decision. The handoff uses a separate fictional meeting and editable draft.

The public GitHub Pages site serves static files. It runs voice comparison locally and selects the corresponding [recorded EverOS calls](../web/everos-traces.json). Both sample speakers, the guest and every transcript are synthetic. The records and acoustic features are public. Switching speakers demonstrates routing, not access control. Never put personal data, a shared key or a private recording in these fixtures.

## What actually ran

| Stage | Implementation |
| --- | --- |
| Voice input | Kokoro multi-language v1.1 int8 with sherpa-onnx 2.0.4 synthesized the Mandarin scripts. Voice IDs 24 and 69 each have a separate enrollment, two statements and two questions. Voice 3 is an unenrolled control. English captions translate the Mandarin samples. |
| Matching | The browser compares [precomputed features](../web/samples.json) from the MP3s using [the same matcher](../web/memory.js) as the microphone. The question and original statement must match the same reference. The top cosine similarity must reach 0.90 and lead by 0.045. These demonstration settings do not measure real-world accuracy. |
| Write and extraction | The [capture script](../scripts/capture_showcase.py) submits the scripts as text. It uses EverOS Open Source 1.8.0 with an extraction adapter that copies the original text as the summary. No ASR, generative model, embedding provider or reranker takes part in the recording. |
| Recall | EverOS stores both topics for both speakers in the same project before any question is submitted. Each search uses a user ID, a keyword query and a limit of one. The capture fails on a missing, wrong-topic or wrong-owner result. The page formats the summary and exposes the original request and response. |
| Other examples | The [four devices](../web/devices.html) use simulated state. The [handoff](handoff.md) shows fictional sources and exports a real local Markdown file. Neither online example writes to EverOS or controls hardware. |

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

The first command exercises EverOS through its in-process ASGI API and replaces the trace JSON. Request IDs, timestamps and scores may vary. The second uses FFmpeg to decode the twelve public [release clips](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/tag/docs-media-v2) at 16 kHz and rebuild the features and waveform envelopes. You can pass a directory containing the original showcase MP3s. Feature values can vary slightly with the decoder. No personal audio is needed.
