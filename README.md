<h1 align="center">EverOS Voiceprint</h1>

<p align="center">
  <strong>One microphone. Three voices. One release decision.</strong><br>
  Match each voice to an EverOS user ID and bring that person’s history into the conversation.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="docs/handoff.md">Project handoff</a> &nbsp;·&nbsp;
  <a href="#where-your-data-goes">Data flow</a> &nbsp;·&nbsp;
  <a href="#the-coffee-test">Voice setup</a> &nbsp;·&nbsp;
  <a href="docs/gallery.md">Gallery</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/handoff.png">
    <img src="docs/media/handoff.gif" width="896" alt="Select Jules, compare pending speech with an extracted episode, then switch to Priya, cite the release policy and download a decision record.">
  </picture>
</p>

<p align="center">
  <em>Interactive example with fictional data</em> &nbsp;·&nbsp;
  <a href="docs/media/handoff.mp4">Video</a> &nbsp;·&nbsp;
  <a href="docs/media/handoff.png">Still</a> &nbsp;·&nbsp;
  <a href="examples/decision.md">Decision record</a>
</p>

**Should the Android rollout go beyond 10%?** Jules reports a crash rate of **0.7%**. The team’s policy requires **less than 0.5% for 24 hours**. Maya calls a hold. Priya takes the next shift and finds a clue in a past agent run. The crash only appeared on clean installs.

In [Project handoff](docs/handoff.md), switch speakers to compare their statements with earlier episodes and preferences. Check the shared policy, review the agent’s experience and export a decision with an owner and a follow-up time.

EverOS Voiceprint runs on **Windows, macOS and Linux**. Speaker matching and transcription run locally. Connect [EverOS Cloud](https://everos.evermind.ai) or [EverOS Open Source](https://github.com/EverMind-AI/EverOS) for memory extraction and search.

<br>

## Quick start

Clone the repository with **Git**.

```bash
git clone https://github.com/cyfyifanchen/EverOS-VoicePrint.git
cd EverOS-VoicePrint
```

**Explore first.** After cloning, open [web/handoff.html](web/handoff.html) directly from disk. No installation, microphone or key is needed for the example. Select Jules, switch to **After extraction**, then select Priya. Expand **Knowledge base** and try **Cite in handoff**.

**Run the voice room.** Install **Python 3.11** with `venv` and pip. Use **Chrome or Edge** with a microphone or a single-speaker WAV file.

| Operating system | Terminal | Start Voiceprint |
| --- | --- | --- |
| Windows x64 | PowerShell | `.\run.bat` |
| macOS on Apple silicon | Terminal | `./run.sh` |
| Linux x86-64 | Bash | `./run.sh` |

Start the app with the command above and open [127.0.0.1:8765](http://127.0.0.1:8765). Wait for **Voiceprint** and **Transcription** to finish loading. The first launch creates `.venv` and `.env`, installs the CPU dependencies, fetches 3D-Speaker and downloads roughly 2 GB of speech models. Use `Ctrl+C` to stop the service.

With **EverOS offline**, you can enroll voices, transcribe turns and draft a local handoff. To retrieve real history, connect a backend below. See [how to run a meeting](docs/handoff.md#use-your-own-meeting) or start with [two voices and a microphone](#the-coffee-test).

[Platform notes and checks](docs/guide.md#platforms) · [Choose a Python version](docs/guide.md#setup) · [Troubleshooting](docs/guide.md#troubleshooting)

<br>

## Where your data goes

![The microphone feeds local speaker matching and transcription. Remember sends the speaker ID and transcript to one backend. Ask retrieves excerpts with that same ID.](docs/media/memory-flow.svg)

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

Restart Voiceprint and reload the page. Put any language model credentials in the **EverOS server’s** configuration. Leave the Voiceprint API key empty for the default loopback server.

</details>

Check the destination at the top right and verify a response under **EverOS request**. Connecting does not automatically upload earlier local turns.

### From speech to a handoff

| When you… | What happens |
| --- | --- |
| **Remember** | A local voice match selects the speaker ID. EverOS can buffer the transcript as working memory in that session. |
| **Extract memories** | EverOS can turn a conversation into an episode, pull out facts and update that person’s profile. Indexing can take longer. |
| **Open handoff → Find context** | Search current working memory and that speaker’s history. Optionally look up shared knowledge and the agent’s past cases and skills using a topic you enter. |
| **Review handoff** | Check the evidence, cite a document and save the fields you approve as Markdown. The handoff performs no remote writes. |

Ordinary speech never becomes a team policy or an agent run by itself. [See which records live where](docs/handoff.md#where-the-evidence-comes-from) · [Connect a library and an agent](docs/handoff.md#connect-shared-sources)

<br>

## The coffee test

Ask everyone for permission before recording. Give each speaker a distinct ID and leave a short pause between turns. These clips use the actual interface with simulated audio and service responses. We shortened the recording and wait times. The same controls work with Cloud and Open Source.

### 1. Enroll a voice

Open **Enroll / Upload audio**. Enter `Lin Yue` and `001`, select **Record 8 s** and read the prompt aloud. Repeat with `Zhou Yan` and `002`. You can also upload a WAV with at least 3 seconds of audio and 1.5 seconds of speech.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/enroll.png">
    <img src="docs/media/enroll.gif" width="800" alt="Open Enroll / Upload audio, enter Lin Yue and 001, then record and confirm the new profile.">
  </picture>
</p>

Want to start talking right away? In **Remember** mode, a sufficiently distinct new voice can get a temporary profile. Use **Claim** to [link it to an ID](docs/guide.md#guest-profiles).

### 2. Remember two preferences

Select **Remember** and **Start listening**. Allow microphone access. Have each person speak alone, or submit one recording at a time with **Upload a WAV for one turn**.

| Speaker | Say this | Verify under **EverOS request** |
| --- | --- | --- |
| Lin Yue | “I like iced coffee without sugar.” | `messages[0].sender_id` is `"001"` |
| Zhou Yan | “I like hot coffee with extra milk.” | `messages[0].sender_id` is `"002"` |

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/remember.png">
    <img src="docs/media/remember.gif" width="800" alt="Two speakers take turns. Voice match highlights 001 and then 002 as their transcripts appear on separate cards.">
  </picture>
</p>

The illuminated figure shows the match. The transcript on the card is local. Before the next speaker starts, check the latest `/memory/add` response. **`accumulated` means EverOS accepted the message.** Extraction can still be pending.

### 3. Extract once, then ask twice

Select **Extract memories**. The page checks for new memories after five seconds. If indexing is still running, wait and select **Refresh**. Choose **Ask** and start listening again if you stopped.

Have each person ask **“What kind of coffee do I like?”** Both example statements contain “coffee”, so this works with keyword search. On Cloud you can also try the less literal question from the [preference demo](docs/gallery.md#voice-to-memory), **“What’s my usual order?”**

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/ask.png">
    <img src="docs/media/ask.gif" width="800" alt="Extract both sessions, select Ask, and compare two sets of search results for the same question.">
  </picture>
</p>

Check the `/memory/search` request after each turn. Lin’s voice should select `user_id = "001"` and Zhou’s `"002"`. The question is a search query. It does not become a new preference. Select **Stop listening** to release the microphone.

[Follow one request through both services](docs/data-flow.md#follow-one-turn) · [Try five speakers](docs/gallery.md#motion-studies) · [Local API](docs/guide.md#local-api)

<br>

## Privacy and limits

Keep this prototype on loopback. It has no sign-in or access control. A voice match can be wrong, particularly during overlapping speech. Use it to route turns, never to authenticate a person. Ambiguous matches skip writing, searching and voiceprint updates.

**Remove** and **Clear** affect local records only. [Review storage, guest migration and deletion](docs/data-flow.md#storage-and-deletion) before using real conversations. For Mandarin transcription, set `ASR_MODEL=paraformer-zh` in `.env` and restart.

[Configuration](docs/guide.md#configuration) · [Run the tests](docs/guide.md#tests) · [Implementation and verification](docs/data-flow.md#verification)

<br>

## Acknowledgements

Thank you to the speech researchers at **Alibaba** and to the open-source contributors who made it possible to run both speech models locally.

- [3D-Speaker](https://github.com/modelscope/3D-Speaker) provides the speaker toolkit. See [Yafeng Chen et al., *3D-Speaker-Toolkit*](https://arxiv.org/abs/2403.19971) and [Hui Wang et al., *CAM++*, Interspeech 2023](https://www.isca-archive.org/interspeech_2023/wang23ha_interspeech.html).
- [FunASR](https://github.com/modelscope/FunASR) provides speech transcription. See [Zhifu Gao et al., *FunASR*](https://arxiv.org/abs/2305.11013). [ModelScope](https://github.com/modelscope/modelscope) distributes the [CAM++ speaker model](https://modelscope.cn/models/iic/speech_campplus_sv_zh-cn_16k-common) and [English Paraformer model](https://modelscope.cn/models/iic/speech_paraformer-large-vad-punc_asr_nat-en-16k-common-vocab10020).
- [EverMind’s EverOS](https://github.com/EverMind-AI/EverOS) provides memory storage, extraction and retrieval. [PyTorch](https://github.com/pytorch/pytorch), [TorchAudio](https://github.com/pytorch/audio) and [FastAPI](https://github.com/fastapi/fastapi) power the local service.

The monochrome particle room takes visual inspiration from the moving pin displays in *Man of Steel* (2013). The [WebGL scene](web/room.js) is original to this project.

## License

[MIT](LICENSE) © 2026 Elliot Chen. Third-party code, model weights and hosted services remain subject to their own terms. See [upstream sources and licenses](docs/guide.md#upstream-sources).
