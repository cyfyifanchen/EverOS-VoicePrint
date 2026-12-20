[EverOS Voiceprint（简体中文）](../README.md) &nbsp;·&nbsp; [English](../README.en.md)

# Run and develop

[Platforms](#platforms) · [Setup](#setup) · [Data flow](data-flow.md) · [Configuration](#configuration) · [Guest profiles](#guest-profiles) · [Local API](#local-api) · [Tests](#tests) · [Troubleshooting](#troubleshooting) · [Sources](#upstream-sources)

## Platforms

Voiceprint uses CPU inference on **64-bit Python 3.11**. The supported targets below refer to the Voiceprint app. For a self-hosted backend, use a [separate EverOS server environment](data-flow.md#everos-open-source).

| Target | Tested runner | Start in the repository root |
| --- | --- | --- |
| Windows x64 | Windows Server 2022 | PowerShell · `.\run.bat` |
| macOS on Apple silicon | macOS 15 | Terminal · `./run.sh` |
| Linux x86-64 | Ubuntu 24.04 | Bash · `./run.sh` |

The [three-platform run](https://github.com/cyfyifanchen/EverOS-VoicePrint/actions/runs/49701977837) exercised each native launcher and local HTTP endpoints with synthetic audio and simulated models. It also installed the full CPU dependencies, checked the Python environment and imported the speech packages and pinned CAM++ source. Actual speech inference and the [two-speaker self-hosted test](data-flow.md#verification) ran on Apple silicon. Hosted runners do not exercise a physical microphone.

For Linux, use a distribution with glibc 2.28 or newer. Check the [PyTorch](https://download.pytorch.org/whl/cpu/torch/) and [TorchAudio](https://download.pytorch.org/whl/cpu/torchaudio/) CPU wheels if installation fails. Intel Macs, Windows on ARM and musl-based Linux distributions are outside this test matrix.

## Setup

Follow the [quick start](../README.en.md#quick-start). The launchers reuse an existing `.venv`. On a fresh checkout, they use the executable specified by `PYTHON` or look for Python 3.11 first. If a previous environment uses an incompatible interpreter, stop the server and rename `.venv` before starting again. Keep `.env` and `data/` in place to preserve settings and local profiles. To choose the interpreter explicitly, create the environment before the first launch.

**Windows PowerShell**

```powershell
py -3.11 -m venv .venv
.\run.bat
```

**macOS and Linux**

```bash
python3.11 -m venv .venv
./run.sh
```

1. The scripts run [bootstrap.py](../bootstrap.py) in the project environment. Linux and Windows get matching CPU wheels for PyTorch and TorchAudio from the PyTorch index. The launcher checks for missing packages without loading the speech models. It runs pip again if a package is missing or the requirements change. It creates `.env` from [the template](../.env.example) only when missing.
2. The first run fetches the pinned 3D-Speaker source from GitHub. If you already have a compatible checkout, copy `.env.example` to `.env` before starting and set `SPEAKER_REPO` to that directory. An existing checkout is left untouched.
3. The local service starts at [127.0.0.1:8765](http://127.0.0.1:8765). The browser can open while models are loading. ModelScope checks the local cache before downloading missing weights. Allow several GB of free space for dependencies and models.
4. After editing `.env`, stop the process with `Ctrl+C`, start it again and reload your tab. On macOS, [scripts/restart.command](../scripts/restart.command) is an optional restart shortcut for this checkout.

**Port already taken?** Set `VOICEPRINT_PORT` in your shell before launch. For example, run `VOICEPRINT_PORT=8766 ./run.sh` in Bash. In PowerShell set `$env:VOICEPRINT_PORT = "8766"` and then run `.\run.bat`. Open the printed loopback address. The optional Finder shortcut uses port 8765.

## Configuration

Settings come from the environment and `.env`. Existing shell variables take precedence. Keep the default cloud URL with an empty key for local-only operation.

| Setting | Default | Effect |
| --- | --- | --- |
| `EVEROS_BASE_URL` | `https://api.evermind.ai` | Destination for text and memory operations |
| `EVEROS_API_KEY` | Empty | Enables [EverOS Cloud](https://everos.evermind.ai) when provided |
| `EVEROS_API_PREFIX` | `/api/v2` | Prepended to each memory route |
| `EVEROS_APP_ID` / `EVEROS_PROJECT_ID` | `voiceprint_poc` / `default` | Scope for memory and open-source knowledge requests |
| `EVEROS_SEARCH_METHOD` | `auto` | Selects `hybrid` for Cloud and `keyword` for other hosts. Explicit methods are `keyword`, `hybrid`, `vector` and `agentic`. Verify the provider requirements on your server |
| `REPLY_BASE_URL` / `REPLY_MODEL` | Empty | Set both to enable an optional [reply model](#reply-model) after a successful personal search |
| `REPLY_API_KEY` | Empty | Optional bearer key for the reply model only |
| `EVEROS_KNOWLEDGE` | `off` | Set to `on` for [read-only knowledge search](handoff.md#connect-shared-sources) in the handoff |
| `EVEROS_KB_ID` | Empty | Required for Cloud knowledge search. Open Source uses the app and project |
| `EVEROS_AGENT_ID` | Empty | Enable case and skill lookup for this agent during a handoff |
| `SESSION_MODE` | `per_user` | Session ID is `<room>__<user_id>`. Experimental `shared` uses the room alone |
| `ROOM_ID` | `room_YYYYMMDD` | Set at server startup. Choose a unique name to separate demo runs |
| `MATCH_THRESHOLD` | `0.45` | Minimum cosine similarity. The UI slider changes the running server until restart |
| `NEW_SPEAKER_BELOW` | `0.30` | Below this score a new voice can become a guest in remember mode |
| `NEW_SPEAKER_MIN_SECONDS` | `2.0` | Minimum trimmed duration for a new guest |
| `MIN_SECONDS` | `1.0` | Minimum trimmed duration to process a turn |
| `ASR` / `ASR_MODEL` | `on` / `paraformer-en` | Set `ASR=off` for matching alone. Without transcripts there are no new memory writes or voice queries |
| `SPEAKER_REPO` | `./3D-Speaker` | Path to the 3D-Speaker source tree |
| `SV_MODEL_ID` | [CAM++ Chinese](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) | Supported IDs are listed in [voiceprint.py](../server/voiceprint.py). Re-enroll with a fresh registry after changing models |
| `KEEP_LAST_AUDIO` | `off` | Set to `on` to save the latest processed utterance to `data/last_utterance.wav` during debugging |

**Transcription language.** Fresh installs use `paraformer-en` for English. For Mandarin, set `ASR_MODEL=paraformer-zh` in `.env`. A previously configured model stays selected after an update. Restart the service and reload the browser after switching. The first use of each model downloads its weights. Changing the transcription model leaves the voiceprint registry intact.

**Custom endpoints.** [Choose a destination](data-flow.md#everos-cloud) and restart after changing it. The client enables requests to a custom non-cloud URL even with an empty key. Use a trusted endpoint implementing the [client’s v2 JSON contract](../server/everos.py). It needs POST routes for `/memory/add`, `/memory/flush`, `/memory/get`, `/memory/search` and guest cleanup via `/memory/delete`. Verify your server’s API before pointing the app at it. Check the [Cloud SDK examples](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/quickstart.md) for context.

### Reply model

**Ask** works with just the memory backend and an installed system voice. For a conversational answer that combines up to three matching summaries, point Voiceprint at a trusted Chat Completions server. For example, if your local model server listens on port 11434, edit `.env` and replace the placeholder with a loaded model name.

```dotenv
REPLY_BASE_URL=http://127.0.0.1:11434/v1
REPLY_MODEL=your_model_name
REPLY_API_KEY=
```

Restart Voiceprint and reload the tab. The URL must end in `/v1`. Use HTTPS for remote services. Voiceprint appends `/chat/completions` and accepts an optional bearer key for that service. The EverOS key stays with EverOS. Leave the reply settings blank to keep the default readback.

**Search results** identifies the source. **Model reply** uses the provider. **From memory** uses the first available summary, with simple preferences phrased for speech. If the model times out or returns unusable text, the app falls back to readback. Expand the matching memories to check an answer. A model may make mistakes.

**Continuous listening.** Ask “How do I like my coffee?” and then “What about sugar?” For short follow-ups like this, the app can use the previous question for up to 90 seconds. A new voice match must identify the same speaker in the same listening session. Switching speakers, leaving Ask or stopping the microphone breaks the link. The app does not feed earlier assistant replies into the next prompt.

**Playback.** The browser selects a [local voice](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) for English or Mandarin. **Voice off** mutes automatic playback and keeps the answer on screen. The browser remembers this preference. Use **Replay** to hear one answer. **Esc** and **Stop reply** cancel speech while listening continues. Voice interruption requires a microphone track reporting [echo cancellation](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/echoCancellation). With other tracks the app ignores mic frames during playback. Headphones help prevent feedback.

### What gets stored

- **Local** — `data/registry.json` contains names, user IDs, embeddings, transcripts including questions, session IDs and write status. Treat it as sensitive. The request panel and `/api/state` can expose personal information. Keep the server on loopback. It has no authorization layer.
- **EverOS** — Remember sends a timestamped message with speaker ID, name and text. Ask sends the query and user ID. Both include app and project IDs. The browser displays the returned episodes and profiles. Access control must be enforced by the backend. Using separate sessions alone cannot provide it.
- **Reply model** — When enabled, the provider receives the question, the previous question for a qualifying follow-up and up to three filtered summaries. These texts may contain personal information. Review the provider’s retention policy. The generated answer is not saved to the Voiceprint registry or written to EverOS. Muting playback leaves generation enabled. Clear `REPLY_MODEL` and restart to disable it.
- **Deletion** — **Remove** removes one local profile and its turns. **Clear** resets the local registry. Delete any debug WAV separately and use your EverOS deployment’s deletion tools for remote records. Stop the service before manually managing local files. Model caches live outside the registry.

## Guest profiles

In remember mode, a sufficiently long, distinct new voice can get a temporary `spk_…` ID. With EverOS enabled, its transcript can be sent immediately under that ID. In ask mode, unknown speakers are skipped.

**Claim** links the guest to a permanent ID. An existing ID merges profiles. Check both voices first. When connected, claiming copies the guest’s remembered turns in order, including unsent local turns, then saves the merged profile. Tagged turns retain their original meeting. Older turns without session tags use the current session for replay and stay out of the local handoff list. If the guest had remote writes, the app requests deletion of the old guest’s remote records. Check the cleanup result separately. User cleanup can leave buffered guest messages behind. [Review deletion scope](data-flow.md#storage-and-deletion).

After a failed transfer, **Resume claim** resumes after the last acknowledged message. Losing a response after a successful write may cause a duplicate on retry. Offline claims require a local-only guest with no remote migration in progress.

## Local API

Use the [interactive API docs](http://127.0.0.1:8765/docs) with the service running. Use synthetic or consented data. Routes operate on the running app’s registry.

| Route | Input and behavior |
| --- | --- |
| `GET /handoff` | Project review. Add `?example=1` for an offline illustration |
| `GET /api/handoff` | Snapshot of local Remember turns tagged with the current room, plus source settings |
| `POST /api/handoff/context` | JSON `{"user_id":"001","query":"Android rollout"}`. Search working memory, personal history and any configured knowledge base and agent. Uses the current session for the buffer only |
| `GET /api/state` | Model readiness, profiles, local turns and settings |
| `POST /api/enroll` | Multipart `audio`, `user_id`, optional `name`. A second recording for the same ID updates its embedding |
| `POST /api/identify` | Multipart `audio`. Preview a match without transcription or updates |
| `POST /api/utterance` | Multipart `audio` and `mode` set to `remember` or `ask`. A successful search includes `reply` with `text`, `lang` and `source` (`memory`, `model` or `no_match`). Pass an optional `ask_handle` from the last answer as `previous_ask` for a follow-up. Playback runs in the browser. |
| `POST /api/config` | JSON `threshold` changes the current match threshold |
| `POST /api/bind` | JSON `guest_id`, `user_id` and optional `name` to claim or merge a guest |
| `POST /api/flush` | Request memory extraction for tracked sessions |
| `GET /api/memories?user_id=001` | Read episodes and profiles for that user |
| `POST /api/speaker/delete` | JSON `user_id` removes that local profile and its turns |
| `POST /api/reset` | Clear the entire local registry |

The voice room requests `?recent_only=1` on routes that return speaker cards. Each card gets the four most recent Remember turns for that speaker. Omit the parameter to get the full local history. This setting leaves the registry and handoff unchanged. Once a live preview identifies a speaker, the browser waits for the end of the turn and sends the complete recording for a final match.

To test without a microphone, replace the filenames with two different single-speaker clips from the same person. Use the default empty Cloud key to preview the proposed write.

```bash
curl -F 'user_id=001' -F 'name=Lin Yue' -F 'audio=@enroll.wav' http://127.0.0.1:8765/api/enroll
curl -F 'mode=remember' -F 'audio=@turn.wav' http://127.0.0.1:8765/api/utterance
```

## Tests

Run these commands in a clean Python 3.11 virtual environment to test without model downloads, a microphone or credentials. If you already ran the launcher, skip the installation step and use `.venv/bin/python` on macOS or Linux, or `.\.venv\Scripts\python.exe` on Windows.

```bash
python -m pip install -r requirements-test.txt
python -m unittest discover -s tests -v
python tests/smoke_launcher.py
```

The [route suite](../tests/test_voiceprint.py) isolates the registry in a temporary directory. It uses generated audio, controlled embeddings and simulated EverOS responses to check routing, uncertain matches, write acknowledgements, recovery and audio handling. The [source tests](../tests/test_sources.py) cover both knowledge routes, provider errors and agent ownership. The [launcher check](../tests/smoke_launcher.py) copies the app into a temporary directory with spaces in its name, starts a local server, enrolls a synthetic WAV and checks both request previews, the handoff assets and offline behavior. These checks do not benchmark model accuracy.

The [reply tests](../tests/test_replies.py) cover both languages and model fallback. Run `node --test tests/replies.test.cjs tests/voice-engine.test.cjs tests/showcase.test.cjs` with Node.js 20+ for [playback](../tests/replies.test.cjs), acoustic matching and [showcase routing](../tests/showcase.test.cjs). They use a simulated browser voice and microphone frames. Running the app itself does not require Node.js.

The [Tests workflow](../.github/workflows/test.yml) runs these checks on all three systems. To repeat the full dependency check in GitHub Actions, choose **Tests → Run workflow** and enable **Install and import the full CPU stack without downloading speech models**.

## Documentation media

Attach review screenshots and recordings directly to the issue or pull request. The [documentation assets](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/tag/docs-media-v2) live on GitHub Releases. Use a new filename or tag when replacing a demo so existing links keep working. Update both READMEs and the [gallery](gallery.md), including the still image for reduced motion.

Run `python scripts/check_tree.py` from the repository root after staging changes. It flags files covered by [the ignore rules](../.gitignore) and individual files over 1 MiB. CI checks every commit in a pull request. If you accidentally commit a recording, remove it from the local commits before pushing.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Windows cannot find Python | Install 64-bit Python 3.11 and its launcher. Check `py -3.11 --version` or create `.venv` with the full path to Python |
| Linux reports missing venv or SoundFile | Install your distribution’s matching Python venv package and libsndfile, for example `python3.11-venv` and `libsndfile1` where available |
| macOS or Linux reports permission denied | Run `bash run.sh` from the project directory |
| Self-hosted search returns 422 | Use `EVEROS_SEARCH_METHOD=auto` or `keyword` until embedding support is configured. [Check your server](data-flow.md#read-the-response) |
| Setup stops | Check Python architecture and pip output. Confirm access to PyPI, GitHub, ModelScope and the PyTorch CPU index where applicable. Restart after fixing connectivity |
| Voiceprint or ASR stays unavailable | Check startup logs and `status` in `/api/state`. Try `ASR=off` to isolate speaker matching |
| No microphone input | Open the loopback URL directly, grant OS and browser permission, and check the selected input. A WAV upload bypasses the mic |
| Text but no audio | Switch to **Ask** with **Voice on**. Click **Replay**. If a local voice is missing, install the matching system voice, reopen Chrome or Edge and try again. Check the browser’s audio output. Uncertain matches, failed searches and offline previews stay silent |
| Replies cut out or trigger more questions | Use headphones or reduce speaker volume. Loud background speech or residual echo can trigger an interruption |
| Only **From memory** appears | Check `status.reply.model_enabled` at `/api/state`, the model name, provider key and base URL. A search without a summary skips generation |
| Upload rejected | Use WAV under 20 MiB and at most 120 seconds, 8–192 kHz, up to eight channels. Short mono clips at 16 kHz work well. Decoded audio also has a sample limit |
| Repeated uncertain matches | Speak longer, closer to the mic, with a pause between speakers. With default settings, a score from 0.30 up to but excluding 0.45 is uncertain. A match also needs a 0.08 lead over the runner-up. Scores represent cosine similarity |
| Wrong speaker | Avoid overlap. Re-enroll in the same room and compare several known and unknown samples before tuning the threshold. Raising it rejects more weak matches |
| A turn appears locally but recall is empty | Check the most recent request. The API returns `sent: false` if the request was never sent. An accepted `accumulated` message may still need extraction. Use **Extract memories**, wait, then **Refresh**. Check the app, project and user ID |

## Upstream sources

This repository’s [MIT license](../LICENSE) covers its original work. The launcher retrieves upstream code and weights separately.

| Source | Role | Terms |
| --- | --- | --- |
| [3D-Speaker at the pinned commit](https://github.com/modelscope/3D-Speaker/tree/065629c313eaf1a01c65c640c46d77e61e9607b4) | CAM++ architecture and feature extraction reference | [Apache-2.0](https://github.com/modelscope/3D-Speaker/blob/065629c313eaf1a01c65c640c46d77e61e9607b4/LICENSE) |
| [FunASR](https://github.com/modelscope/FunASR) | Speech recognition toolkit | [MIT](https://github.com/modelscope/FunASR/blob/main/LICENSE) |
| [EverOS](https://github.com/EverMind-AI/EverOS) | Memory platform | [Apache-2.0](https://github.com/EverMind-AI/EverOS/blob/main/LICENSE) for the open-source project. Hosted services have separate terms |

Review the individual model cards before deploying or redistributing weights. The defaults use [CAM++](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common), [Paraformer English](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020) and, when available, [FSMN-VAD](https://modelscope.cn/models/iic/speech_fsmn_vad_zh-cn-16k-common-pytorch) and [CT-Transformer punctuation](https://modelscope.cn/models/iic/punc_ct-transformer_cn-en-common-vocab471067-large). The optional Mandarin model is [SeACo-Paraformer](https://modelscope.cn/models/iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch).
