[EverOS Voiceprint（简体中文）](../README.md) &nbsp;·&nbsp; [English](../README.en.md) &nbsp;·&nbsp; [Installation](../README.en.md#quick-start) &nbsp;·&nbsp; [Data flow](data-flow.md)

# Should we expand the Android rollout?

Jules reports a **0.7%** crash rate. The release policy requires **less than 0.5% for 24 hours**. Maya holds the rollout at 10%. Priya takes the next shift. When she opens the handoff, she needs the reason for the hold, the test that caught the last regression and a time to check again.

[Watch the walkthrough](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v1/handoff.mp4) · [Read the resulting decision](../examples/decision.md) · [Trace the sources](#where-the-evidence-comes-from)

## Try the example

Open [web/handoff.html](../web/handoff.html) **from a local clone** in Chrome or Edge. Keep the two adjacent JavaScript files with it. If the app is running, select **Try an example** below the voice room. This example uses fictional records and runs in the browser without reading the registry, requesting microphone access or contacting EverOS.

1. Select **Jules · 002**. Look at **Working memory**. His report is still in the session buffer. The episode below it is from an earlier release.
2. Switch to **After extraction**. Expand **Episodic memory** to compare the new episode, its atomic fact and the older release. The original transcript on the left stays intact.
3. Select **Priya · 003**. Her history replaces Jules’s. The shared release policy and the agent’s experience stay relevant to both speakers.
4. Open **Agent memory**. A previous case explains why testing upgrades alone can miss this crash. A skill describes a repeatable check.
5. Expand **Knowledge base** and choose **Cite in handoff**. Review the editable example, then select **Download Markdown**. The reference names the policy. The record leaves personal history out.

![Priya’s statement after extraction, with the earlier shared release policy and agent experience visible alongside it.](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-after.webp)

The timeline illustrates one possible result. A real extraction can combine turns, omit details or leave a profile unchanged. The app shows the records it receives. It never derives a release decision from a voice match.

## Use your own meeting

1. Choose [Cloud](data-flow.md#everos-cloud) or [Open Source](data-flow.md#everos-open-source). Use an isolated test project and set a fresh `ROOM_ID` for each meeting. Keep `SESSION_MODE=per_user`. Configure any [additional sources](#connect-shared-sources) before restarting.
2. Get consent. [Enroll each speaker](../README.en.md#1-enroll-a-voice) with a stable ID. Select **Remember** and record a statement about the Android rollout. Check the name, transcript, numbers and write response before continuing.
3. Select **Open handoff**. The new tab lists current-room statements. Use **Refresh turns** for new speech or after claiming a guest. Questions, other rooms and older entries with no session tag stay out of this list. **Accepted** means the message write was acknowledged. **Unconfirmed** also covers local-only turns.
4. Pick a statement and enter a topic safe for all enabled sources, such as `Android rollout`. Select **Find context**. A search concerns that speaker and topic. The buffer can include other statements by that speaker in this session. Choosing a different speaker clears the results until the next search.
5. In the voice room, **Extract memories** requests extraction for **all tracked sessions**. Allow time for indexing, then run **Find context** again. A cleared buffer alone does not prove an episode was created. Check the episode content and ID. Keyword search can miss related wording.
6. Use **Review handoff** or cite a knowledge topic. Write the decision, owner, review time in UTC and next step. In a live room, the topic can prefill the project name. You decide what the team should see. Download the file before closing or reloading the tab.

![Editable example of a decision with an owner, review time, concrete check and release policy reference.](https://github.com/cyfyifanchen/EverOS-VoicePrint/releases/download/docs-media-v2/handoff-review.webp)

The draft is local to the tab. **Download Markdown** saves just the form fields. The app does not send a message, publish to the library, run the agent or schedule a reminder. If your team approves the decision, import the reviewed file using your normal document workflow. Keep dated decisions separate from standing policy.

## Where the evidence comes from

**Remember** sends a user message with `sender_id`. EverOS handles buffering and extraction. **Find context** performs independent reads. Only the topic you type is used as query text for shared sources.

| Source | Question it answers | Read path in Cloud and Open Source |
| --- | --- | --- |
| Working memory | What is still waiting in this session? | `POST /memory/search` with `user_id` and `filters.session_id`. Voiceprint reads `unprocessed_messages` and checks app, project, session, sender and user role on every message. |
| Episodic memory | What happened earlier? | A separate `/memory/search` for the same `user_id` across sessions. The handoff excludes mixed-speaker episodes and keeps the episode ID, time, subject and summary. |
| Atomic facts | Which detail supports this episode? | Expand an episode to see any returned `atomic_facts`. The 1.8.0 keyword path can omit these. They are evidence attached to episodes. |
| Profile | Which preferences might matter now? | `include_profile=true` on personal search. The handoff shows current `profile_data.summary` and drops stale or placeholder summaries. Treat inferred preferences as revisable. |
| Knowledge base | What has the team documented? | A separate topic search, by library ID on Cloud or app and project on Open Source. Check the original document before citing it. |
| Agent memory | How did an agent handle similar work? | `/memory/search` with only `agent_id` as owner. Cases describe earlier attempts. Skills describe reusable procedures. A human statement does not create a tool trajectory. |

Paths above use the configured `/api/v2` prefix. The local [handoff route](../server/app.py) derives the session from the room settings. It accepts a known, claimed or enrolled ID with a current-room statement. The [source filters](../server/handoff.py) run before results reach the browser. Disabled sources, failures and empty results have different messages. This is a shared workstation with no sign-in. Anyone who can use the page can switch speakers. Use synthetic or consented data.

### Storage by deployment

**Voiceprint** keeps transcripts and voiceprints locally in `data/registry.json`. The handoff reads a snapshot. After clearing the registry, close any open handoff tabs and remove exported files separately.

**Cloud** manages the buffer, derived user records and agent artifacts on the service. Identify memory records by the app, project, owner and returned record IDs. Identify library topics by `kb_id`, `doc_id` and topic ID. The [Cloud API](https://github.com/EverMind-AI/everos-cloud-sdk-python/blob/v1/openapi.json) exposes those logical scopes. Cloud does not require access to a server filesystem.

**Open Source 1.8.0** uses a [local storage layout](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/storage_layout.md). With the Voiceprint defaults, the project root is `~/.everos/voiceprint_poc/default_project/`. The session buffer lives in `~/.everos/.index/sqlite/system.db`. Relative to the project root, inspect the following locations.

| Record | Location |
| --- | --- |
| Episodes and atomic facts | `users/<user_id>/episodes/` and `users/<user_id>/.atomic_facts/` |
| Profile | `users/<user_id>/user.md` |
| Team documents | `knowledge/` |
| Agent cases and skills | `agents/<agent_id>/.cases/` and `agents/<agent_id>/skills/` |

Indexes and intermediate logs can also retain data. Use the deployment’s deletion controls. See [storage and deletion](data-flow.md#storage-and-deletion).

## Connect shared sources

Both sources start off. Each can be enabled independently. Use an approved library and a real agent from the same project. Never use a speaker’s ID as a stand-in for an agent.

**Cloud** · Create or choose a test knowledge base in [EverOS Cloud](https://everos.evermind.ai). Import the fictional [Android policy](../examples/android-release-policy.md) if you want to follow this example. Wait for processing to produce searchable topics. Add the relevant values to Voiceprint’s existing `.env`, replacing the placeholders. Leave `EVEROS_AGENT_ID` blank if there is no agent history.

```dotenv
EVEROS_KNOWLEDGE=on
EVEROS_KB_ID=your_library_id
EVEROS_AGENT_ID=your_agent_id
```

The Cloud client calls `POST /api/v2/knowledge_bases/{kb_id}/search`. The library ID scopes this lookup independently of memory app and project fields. Verify the key has access to this library and the v2 memory API.

**Open Source** · Configure both embedding and reranking providers on the [EverOS server](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/knowledge.md) before using knowledge search, including its keyword mode. Check `capabilities.embed` and `capabilities.rerank` at [the health endpoint](http://127.0.0.1:8000/health). Plain personal keyword search can still work without them.

To populate an isolated test project, run this optional command from the repository root with the server on loopback. It uploads only the sample policy. In PowerShell, use `curl.exe`. Match these IDs to Voiceprint’s configuration.

```bash
curl -F "app_id=voiceprint_poc" -F "project_id=default" -F "title=Android rollout" -F "file=@examples/android-release-policy.md" http://127.0.0.1:8000/api/v2/knowledge/documents
```

Check for a document ID and a positive topic count. Enable search in Voiceprint’s `.env`. The client uses `POST /api/v2/knowledge/search` with the configured app and project. Leave the Cloud library field blank.

```dotenv
EVEROS_KNOWLEDGE=on
EVEROS_KB_ID=
EVEROS_SEARCH_METHOD=hybrid
EVEROS_AGENT_ID=
```

**Agent history** · If a prior agent run exists, put its actual ID in `EVEROS_AGENT_ID`. An agent needs its own recorded interactions, including assistant actions and tool results. In the [open-source extraction pipeline](https://github.com/EverMind-AI/EverOS/blob/v1.8.0/docs/how-memory-works.md), only qualifying runs produce cases. Skills can be produced later. An empty search is expected in a fresh project.

Restart Voiceprint after changing settings. Run **Find context** again. For the local API, inspect [the route table](guide.md#local-api) and [what was verified](data-flow.md#verification).
