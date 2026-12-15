<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/title-dark.svg">
    <img src="docs/media/title-light.svg" alt="EverOS VoicePrint" width="424">
  </picture>
</p>

<p align="center">
  <strong>One mic. A memory for every voice.</strong><br>
  Match a voice to a user ID on your device. Let EverOS remember what each person said.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#the-coffee-test">Demo</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/voice-memory.png">
    <img src="docs/media/voice-memory.gif" width="896" alt="Three speakers share their drink preferences. Lin Yue, ID 001, recalls an iced Americano. Zhou Yan, ID 002, recalls a hot latte when asking the same question.">
  </picture>
</p>

<p align="center">
  <em>Simulation</em> &nbsp;·&nbsp;
  <a href="docs/media/voice-memory.png">Still</a> &nbsp;·&nbsp;
  <a href="docs/media/voice-memory.mp4">HD video</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">Gallery</a>
</p>

**“What’s my usual order?”** For Lin Yue, it’s an iced Americano with no sugar. For Zhou Yan, it’s a hot latte with extra milk. Neither has to say their name.

VoicePrint is a local prototype for conversations around a shared microphone. It matches each turn to a speaker, transcribes it, then uses that speaker’s ID to save or search memories in [EverOS](https://github.com/EverMind-AI/EverOS). The animation summarizes the results on cards. The live app shows the memory excerpts returned by EverOS.

<br>

## Quick start

Use **Git**, **Python 3.11** with `venv`, and **Chrome or Edge**. Have a microphone or a WAV file ready. The interface is in Chinese and the default transcription model is for Mandarin. The English animation is translated.

```bash
git clone https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

| Platform | Start the app |
| --- | --- |
| macOS / Linux | `./run.sh` |
| Windows PowerShell | `.\run.bat` |

Open [127.0.0.1:8765](http://127.0.0.1:8765) and wait for **声纹** (voiceprint) and **转写** (transcription) to finish loading. The launcher creates `.venv` and `.env`, installs dependencies and fetches a pinned copy of 3D-Speaker. On first run, ModelScope downloads roughly **2 GB** of model files in addition to the Python packages.

**No key needed for local matching and transcription.** With the default settings, **EverOS 未连接** means memory requests stay on your machine. You can inspect them in **EverOS 请求**. To explore just the animation, open [examples/room.html](examples/room.html) from the cloned folder in a WebGL browser. It uses simulated speakers and needs no installation.

<details>
<summary>Choose a Python version or troubleshoot startup</summary>

If the default Python is a different version, create the environment before the first launch.

- macOS / Linux — `python3.11 -m venv .venv`
- Windows — `py -3.11 -m venv .venv`

The launchers reuse that environment. Stop the service with `Ctrl+C` and run the same command to restart. See [Setup and troubleshooting](docs/guide.md#setup) for model downloads, platform notes and microphone permissions.

</details>

<br>

## The coffee test

Ask everyone for permission before recording. Use a dedicated test project and a different ID for each person.

### 1. Enroll two or three voices

Expand **登记 / 上传音频** (enroll or upload). Enter a name in **名字** and a stable **EverOS user ID**. Choose **录 8 秒** and read the prompt alone, or upload a WAV with at least 3 seconds of audio and 1.5 seconds of speech. Repeat for each speaker.

You can also start in **记住** (remember) and let new speakers talk for a few seconds. Use **认领** (claim) to assign a guest to an ID. [Read how guest records move](docs/guide.md#guest-profiles) before merging with an existing user.

### 2. Connect EverOS for recall

Create an API key in [EverOS Cloud](https://everos.evermind.ai). Stop the app, edit the generated `.env` in the project root, and restart. Replace the placeholder locally. Keep your key out of Git.

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_KEY=your_api_key_here
EVEROS_API_PREFIX=/api/v2
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
```

Use app and project IDs appropriate for your account. Reload the browser tab and wait for both models to finish loading. Connecting does not automatically upload old local turns. Speak new lines after restarting.

### 3. Give each voice a different preference

Select **记住**, click **开始听** (listen) and allow microphone access. Speak one at a time with a short pause between turns. For a file-based demo, use **上传一句话的 WAV** to submit one clip per turn.

| Speaker | ID | Say in Mandarin | Preference |
| --- | --- | --- | --- |
| Lin Yue | `001` | 我爱喝冰美式，不加糖。 | Iced Americano, no sugar |
| Zhou Yan | `002` | 我喜欢热拿铁，多加奶。 | Hot latte, extra milk |
| Xiaoman | `003` | 我喜欢喝少冰的柠檬茶。 | Lemon tea, less ice |

Check the highlighted figure, the scores under **像谁** and the transcript under **记忆**. After each turn, check **EverOS 请求** before the next person speaks. It shows only the latest request. Verify that `/memory/add` succeeded with the expected `sender_id`.

### 4. Ask the same question twice

Click **提取记忆** (extract memories). The app refreshes after five seconds. If extraction is still running, wait and click **刷新** (refresh).

Switch to **提问** (ask). Have Lin Yue and Zhou Yan each say **“我平时喝什么？”** Check `user_id` after each question. The two searches should carry different values. Compare the returned memories with each speaker’s order above. Click **停止听** to release the microphone.

<details>
<summary>See the running interface with sample data</summary>

![The local UI highlights Lin Yue, shows the match scores and places her sentence on her card.](docs/media/desktop.png)

[Mobile layout](docs/media/mobile.png) · [Five speakers](docs/media/speakers.gif)

</details>

<br>

## How it works

The browser splits speech at pauses. On the local server, [CAM++](server/voiceprint.py) matches a 192-dimensional voice embedding against enrolled profiles. [FunASR](server/asr.py) transcribes the same audio in parallel. The [routing code](server/app.py) joins those results before making an [EverOS request](server/everos.py).

| Turn | Local match | EverOS operation |
| --- | --- | --- |
| “I like iced Americanos.” | Lin Yue · `001` | `/memory/add` with `messages[0].sender_id = "001"` |
| “What’s my usual order?” | Lin Yue · `001` | `/memory/search` with `user_id = "001"` |
| “What’s my usual order?” | Zhou Yan · `002` | `/memory/search` with `user_id = "002"` |

By default, each ID gets a separate room session. Ambiguous matches skip writing, retrieval and voiceprint updates. Two people speaking over each other can still be misidentified. Use one voice per turn.

**Privacy.** This prototype has no authentication. Keep it on loopback and treat a voice match as a routing hint, never proof of identity. The local registry stores voice embeddings, IDs and transcripts. When connected, the app also sends text, IDs and related metadata to EverOS. Audio and voice embeddings stay on the machine. **移除** and **清空** affect local records only.

[Settings and data retention](docs/guide.md#configuration) · [API and tests](docs/guide.md#local-api) · [Troubleshooting](docs/guide.md#troubleshooting)

<br>

## Acknowledgements

Thank you to the speech researchers at **Alibaba** and to the open-source contributors who made it possible to run both speech models locally.

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) provides the speaker toolkit. See [Yafeng Chen et al., *3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971) and [Hui Wang et al., *CAM++*, Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html).
- [FunASR](https://github.com/modelscope/FunASR) provides Mandarin transcription. See [Zhifu Gao et al., *FunASR*](https://arxiv.org/abs/2305.11013). [ModelScope](https://github.com/modelscope/modelscope) distributes the [speaker](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) and [transcription](https://modelscope.cn/models/iic/speech_seaco_paraformer_large_asr_nat-zh-cn-16k-common-vocab8404-pytorch) models.
- [EverMind’s EverOS](https://github.com/EverMind-AI/EverOS) provides memory storage, extraction and retrieval. [PyTorch](https://github.com/pytorch/pytorch), [TorchAudio](https://github.com/pytorch/audio) and [FastAPI](https://github.com/fastapi/fastapi) power the local service.

The monochrome particle room takes visual inspiration from the moving pin displays in *Man of Steel* (2013). The [WebGL scene](web/index.html) is original to this project.

## License

[MIT](LICENSE) © 2026 Elliot Chen. Third-party code, model weights and hosted services remain subject to their own terms. See [upstream sources and licenses](docs/guide.md#upstream-sources).
