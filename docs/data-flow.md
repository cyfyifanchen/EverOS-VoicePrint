[EverOS Voiceprint（简体中文）](../README.md) &nbsp;·&nbsp; [English](../README.en.md) &nbsp;·&nbsp; [Setup and settings](guide.md) &nbsp;·&nbsp; [Visual walkthrough](../README.en.md#the-coffee-test)

# Where one sentence goes

During a [release review](handoff.md), Priya says **“I’ll own the fix and check the dashboard tomorrow at 09:00 UTC.”** A local voice match selects `003`. The app can send that statement to her EverOS session. Later, a search can retrieve her commitment, the release policy and an earlier agent case from separate sources.

The short [coffee test](../README.en.md#the-coffee-test) below isolates the basic write and recall calls. For session buffers, episodes, facts, profiles, shared knowledge and Agent Memory, see [the source map](handoff.md#where-the-evidence-comes-from).

<a href="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.webp">
  <picture>
    <source media="(max-width: 680px) and (prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-mobile.webp">
    <source media="(max-width: 680px)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow-mobile.gif">
    <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.webp">
    <img src="https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/memory-flow.gif" width="100%" alt="Local voice matching and transcription link Lin Yue to ID 001. Remember sends the transcript and sender_id to one backend. Ask searches with the same user_id and returns excerpts.">
  </picture>
</a>

[Local preview](#local-preview) · [EverOS Cloud](#everos-cloud) · [EverOS Open Source](#everos-open-source) · [Request trace](#follow-one-turn) · [Storage](#storage-and-deletion) · [Verification](#verification)

## Local preview

Start with the [Voiceprint launchers](../README.en.md#quick-start) and the unmodified [.env.example](../.env.example). The default Cloud URL with an empty key keeps memory requests on the device. The first installation still needs internet access for packages, 3D-Speaker and model downloads.

1. The [browser](../web/index.html) splits a conversation at pauses and sends each WAV to the local Voiceprint server at `127.0.0.1:8765`. File uploads follow the same local processing path.
2. **Enroll** creates a local voiceprint for a user ID. During listening, `/api/identify` can light up a likely speaker before the turn ends. This preview never saves a memory.
3. For a finished turn, `/api/utterance` runs [CAM++](../server/voiceprint.py) and [FunASR](../server/asr.py) in parallel. CAM++ produces a 192-dimensional embedding. The server compares it against local voiceprints while FunASR produces text.
4. A confident match selects an ID. **Remember** can also create a guest for a distinct new voice. Ambiguous matches and unknown **Ask** speakers stop before any EverOS call.
5. The [local service](../server/app.py) logs an accepted transcript and ID in `data/registry.json`. Open **EverOS request** to inspect what the client would send. With the offline label, it shows that the request stayed on the device.

## EverOS Cloud

Choose this path for managed storage, extraction and retrieval. The local Python service calls `https://api.evermind.ai/api/v2`. It adds the API key as a Bearer header. The browser receives the request body and result without that header.

1. Create an API key in the [EverOS console](https://everos.evermind.ai). Use an app and project intended for this demo.
2. Stop Voiceprint. In the generated `.env` at the repository root, replace the placeholder and adjust the IDs for your account.

```dotenv
EVEROS_BASE_URL=https://api.evermind.ai
EVEROS_API_PREFIX=/api/v2
EVEROS_API_KEY=your_cloud_key_here
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
SESSION_MODE=per_user
```

3. [Restart Voiceprint](../README.en.md#quick-start), reload the page and check the **EverOS Cloud** label. The label reflects configuration. Verify a successful write in **EverOS request** after speaking a new sentence.
4. Follow [the coffee test](../README.en.md#the-coffee-test). Cloud’s default **hybrid** search combines keywords and embeddings, so try asking “What’s my usual order?” after extraction.

Cloud receives the transcript or query, identifiers and request metadata. Audio and speaker embeddings remain on your device. Review the [official Cloud quick start](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/quickstart.md) and [v2 API schema](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/openapi.json) for service details.

## EverOS Open Source

The local Voiceprint app and the open-source memory server are **two processes**. This walkthrough uses [EverOS 1.8.0](https://github.com/EverMind-AI/EverOS/tree/v1.8.0). Keep their Python environments separate. The server can run on a different machine if it is reachable through a trusted, access-controlled endpoint.

### Terminal 1 · Start the memory server

Use **Python 3.12** for this server. Run the following outside the Voiceprint environment. Skip initialization if you already have a configured EverOS installation.

**macOS or Linux**

```bash
python3.12 -m venv "$HOME/.venvs/everos"
source "$HOME/.venvs/everos/bin/activate"
python -m pip install "everos==1.8.0"
everos init
```

**Windows PowerShell**

```powershell
py -3.12 -m venv "$HOME\.venvs\everos"
& "$HOME\.venvs\everos\Scripts\python.exe" -m pip install "everos==1.8.0"
& "$HOME\.venvs\everos\Scripts\everos.exe" init
```

Open `~/.everos/everos.toml` (`$HOME\.everos\everos.toml` in PowerShell). For the [one-key quick start](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/QUICKSTART.md), set `api_key` under the existing `[llm]` section to your [OpenRouter key](https://openrouter.ai/keys). Keep the recommended model and base URL, or configure a compatible provider. This key belongs to the memory server. It is separate from a Cloud key.

Run `everos server start` in the activated environment. In PowerShell, use `& "$HOME\.venvs\everos\Scripts\everos.exe" server start`. Keep the process running. The standalone `everos demo` command does not start the HTTP service.

Open [127.0.0.1:8000/health](http://127.0.0.1:8000/health). Look for `"status": "ok"`. With the basic configuration, `capabilities.embed` and `capabilities.rerank` can both be `false`. **Personal keyword search still works.** [Knowledge search](handoff.md#connect-shared-sources) requires both providers.

### Terminal 2 · Connect Voiceprint

In the Voiceprint checkout, stop the app and edit `.env`. Clear any inherited `EVEROS_API_KEY` in the shell too. Environment variables take precedence over the file.

```dotenv
EVEROS_BASE_URL=http://127.0.0.1:8000
EVEROS_API_PREFIX=/api/v2
EVEROS_API_KEY=
EVEROS_APP_ID=voiceprint_poc
EVEROS_PROJECT_ID=default
EVEROS_SEARCH_METHOD=auto
SESSION_MODE=per_user
```

Run [the launcher for your platform](../README.en.md#quick-start) with **Python 3.11**, then reload [127.0.0.1:8765](http://127.0.0.1:8765). The label should say **Self-hosted**. Use the same word in both preferences and in the question, such as “coffee”. The app selects `keyword` for a custom server. Once embeddings are available, you can set `EVEROS_SEARCH_METHOD=hybrid` and restart.

The server receives text and IDs. It can send text to the provider configured for extraction, embeddings or reranking. For an entirely local deployment, use local providers and verify their settings. Keep the default unauthenticated server on loopback. See the [server API and authentication notes](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/api.md#authentication).

## Follow one turn

Both backends use the [same five memory routes](../server/everos.py) under `/api/v2`. Each memory request includes `app_id` and `project_id`. The optional [knowledge search](handoff.md#connect-shared-sources) has separate routes and scopes. A person keeps their user ID across sessions. In the default `per_user` mode, the session for Lin is `<room>__001`. The room defaults to the server startup date in `room_YYYYMMDD` format.

| Action | Voiceprint calls | What to check |
| --- | --- | --- |
| **Remember** | `/memory/add` | `messages[0].sender_id` is `"001"`. The session buffer holds Lin’s turn. |
| **Extract memories** | `/memory/flush` once per tracked session | A completed extraction makes episodes available for indexing. Check the status below. |
| **Refresh** | `/memory/get` for `episode` and `profile`, per speaker | The cards show episode summaries. The local API also returns profile data when available. |
| **Ask** | `/memory/search` | The current question becomes `query`, with the preceding question added for a qualifying follow-up. The matched ID becomes `user_id`. The UI shows the answer and matching episodes. |
| **Claim** | `/memory/add` under the destination ID, then possibly `/memory/delete` for the guest | Inspect the migration and cleanup separately. [Guest migration details](guide.md#guest-profiles) |

<details>
<summary>Compare the write and the search for Lin Yue</summary>

**Remember** sends one message with the original timestamp in milliseconds. Here the example room is `coffee_demo`.

```json
{
  "app_id": "voiceprint_poc",
  "project_id": "default",
  "session_id": "coffee_demo__001",
  "messages": [{
    "sender_id": "001",
    "sender_name": "Lin Yue",
    "role": "user",
    "timestamp": 1797379200000,
    "content": "I like iced coffee without sugar."
  }],
  "async_mode": false
}
```

**Ask** searches the user’s memories across sessions in this app and project. Here is the self-hosted default. Cloud uses `"method": "hybrid"` with the same IDs.

```json
{
  "app_id": "voiceprint_poc",
  "project_id": "default",
  "user_id": "001",
  "query": "What kind of coffee do I like?",
  "method": "keyword",
  "top_k": 5,
  "include_profile": true
}
```

When Zhou asks the same question, the app changes `user_id` to `"002"`. An **Ask** turn stays in the local transcript log and does not call `/memory/add`.

</details>

### From search to speech

1. The local service filters stale, mixed-speaker and differently attributed episodes from the result. Offline requests, uncertain speaker matches and failed searches produce no spoken answer.
2. [Voiceprint](../server/replies.py) uses the first available summary or says it has no match. An [optional reply model](guide.md#reply-model) receives the question and up to three matching summaries. A short follow-up can include the same speaker’s immediately preceding question for up to 90 seconds. The one-use handle stays between the tab and the local service.
3. The [browser](../web/replies.js) speaks the answer using a local voice. The app never writes the generated reply to EverOS. Stopping playback or disabling automatic speech leaves the text available.

### Read the response

Open **EverOS request** right after each turn. The next turn replaces the request in this panel. For a multi-session flush it shows one response, prioritizing problems. Inspect the local `/api/flush` response in the browser’s Network panel to see every session.

| Response | Meaning | Next step |
| --- | --- | --- |
| Local preview | No request was sent to EverOS. | Connect a backend and speak a new line. |
| `200` · `accumulated` | EverOS accepted the message into a session buffer. | Select **Extract memories**. |
| `200` · `extracted` | Extraction ran. Indexes and profiles may still be updating. | Wait for the five-second refresh. If needed, retry **Refresh** later. |
| `200` · `no_extraction` | Nothing new was extracted from that session. | Check the earlier add response and session ID. |
| `202` · `queued` | Work was accepted for later processing. | Check the returned request ID and task status before resubmitting. |
| `401` or `403` | The service refused access. | Check Cloud credentials or your server’s gateway. |
| `422` · `PROVIDER_NOT_CONFIGURED` | A required provider is unavailable. | For personal memory search without embeddings, use `keyword`. For extraction, check the server’s LLM settings. |
| `200` with no episodes | Search returned no matching excerpts. | Verify the user, app and project IDs. Check extraction, wait for indexing and try a word used in the original statement. |

## Storage and deletion

- **Voiceprint** keeps voice embeddings, names, IDs, transcripts, questions and write acknowledgements in `data/registry.json`. Raw recording retention is off by default. Enabling `KEEP_LAST_AUDIO=on` writes `data/last_utterance.wav`. Remove that file separately after debugging.
- **Cloud** stores the messages and derived memories in your Cloud scope. Use the service’s data management controls to remove them.
- **Open Source** stores memories under its configured root. With the defaults above, inspect `~/.everos/voiceprint_poc/default_project/users/001/episodes/` and `user.md` in that user’s directory. EverOS also maintains local state and indexes. See the [storage layout](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/storage_layout.md).

**Remove** and **Clear** only change the Voiceprint registry. Claiming a guest is a separate operation that can copy local turns to the selected backend and request cleanup of the old guest. When comparing Cloud and Open Source, use separate checkouts or clean test registries. Changing a URL does not move remote records or reset local history. A speaker ID scopes queries. Your backend must enforce authorization.

**Check the original session after a guest claim.** User-scoped cleanup can leave pending messages in a session buffer, as observed on 1.8.0. The app never deletes entire sessions on claim. A shared session can contain other people’s speech. Inspect the [deletion scopes](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/api.md#what-each-scope-deletes) and your retention settings before using this workflow. A reviewed Markdown download is a separate local copy.

## Verification

**[Mandarin coffee demo · 27 s](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/voice-replies-zh.mp4).** Local CAM++ and FunASR matched and transcribed two synthetic speakers. Voiceprint sent each transcript and its speaker ID to an isolated EverOS Open Source 1.8.0 instance. The audio and voiceprints stayed on the Voiceprint machine.

| Speaker | Session | Transcript read back from EverOS | Spoken reply |
| --- | --- | --- | --- |
| Lin Yue · `001` | `coffee__001` | 我喜欢喝热拿铁。 | 你之前说过，你喜欢喝热拿铁。 |
| Zhou Yan · `002` | `coffee__002` | 我喜欢冰美式咖啡。 | 你之前说过，你喜欢冰美式咖啡。 |

1. **Remember.** Each `/memory/add` returned HTTP 200 with `message_count: 1` and `status: accumulated`. A session-scoped search returned the original message and its `sender_id` before extraction.
2. **Extract.** Each `/memory/flush` returned `extracted`. A rule-based test provider copied the transcript into the episode and summary in place of an LLM. We checked both speakers’ Markdown files under `users/<id>/episodes/` after shutting the server down.
3. **Ask.** Both speakers asked “你还记得我最喜欢喝什么咖啡吗？” Keyword search with each `user_id` returned one matching episode. Voiceprint generated the replies above directly from those summaries.

The video replays these results with edited timing, added confirmation sounds and a comparison of the two records. The app uses a voice installed on your device. Open **EverOS request** to [inspect an individual write](#follow-one-turn).

On macOS, two synthetic English voices went through the local HTTP endpoints, real CAM++ matching and FunASR transcription, then an isolated EverOS 1.8.0 server. A local stub returned scripted responses in place of a live language model. Both speakers asked **“What kind of coffee do I like?”** Keyword search returned iced coffee without sugar for `001` and hot coffee with extra milk for `002`. We also verified separate episode files, profile reads, a second flush with no new messages and deletion scoped to a single test ID.

**Project handoff.** In a separate test with two synthetic voices, one speaker managed Android rollout in Canada and the other in Brazil. Voiceprint and Open Source 1.8.0 returned one pending statement per speaker before extraction, then each speaker’s episode and profile after indexing. Both found the same test checklist. The agent search was empty. A separate synthetic tool run produced an agent case that could be recalled by agent ID. The language model, embedding and reranking providers were local test doubles. One transcript changed “manage” to “managed”, and one keyword query missed an indexed episode in a separate run. Check important words against the speaker and try hybrid search when configured.

**Cloud.** Nine request shapes, including buffer, agent and knowledge queries, were checked offline against the [official OpenAPI schemas](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/openapi.json). Client tests use simulated responses. No live Cloud account or hardware microphone was used for these checks. [Platform checks](guide.md#platforms) cover Voiceprint separately from the EverOS server.
