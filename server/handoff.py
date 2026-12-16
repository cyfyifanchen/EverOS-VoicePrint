"""Read a single speaker's release context without merging personal and shared evidence."""
from pydantic import BaseModel, Field

from .everos import _source_error, _text


class ContextIn(BaseModel):
    user_id: str = Field(min_length=1, max_length=256)
    query: str = Field(min_length=1, max_length=500)


def _matches(row, owner):
    return isinstance(row, dict) and all(row.get(k) == v for k, v in owner.items())


def _rows(data, key):
    rows = data.get(key)
    return [row for row in rows if isinstance(row, dict)] if isinstance(rows, list) else []


def working(result, scope, uid, sid):
    out = {"ok": False, "error": None, "items": [], "session_id": sid}
    if not result.get("ok"):
        return {**out, "error": _source_error(result)}
    data = result["response"]["data"]
    if not isinstance(data.get("unprocessed_messages"), list):
        return {**out, "error": "Buffer status unavailable."}
    # A session filter can return the entire room, even on a user-scoped search.
    owner = {**scope, "sender_id": uid, "role": "user", "session_id": sid}
    for row in _rows(data, "unprocessed_messages"):
        if _matches(row, owner) and _text(row.get("content")):
            out["items"].append({"id": _text(row.get("id")), "text": row["content"],
                                 "timestamp": _text(row.get("timestamp"))})
    out["ok"] = True
    return out


def personal(result, scope, uid):
    out = {"ok": False, "error": None, "episodes": [], "profiles": []}
    if not result.get("ok"):
        return {**out, "error": _source_error(result)}
    data = result["response"]["data"]
    if not isinstance(data.get("episodes"), list):
        return {**out, "error": "Personal search unavailable."}

    def current(row, owner):
        # A matching user ID must not override stale or conflicting sender metadata.
        return (_matches(row, owner) and not row.get("stale")
                and row.get("sender_id") in (None, uid)
                and row.get("sender_ids") in (None, [], [uid]))

    for row in _rows(data, "episodes"):
        if not current(row, scope) or row.get("user_id") not in (None, uid):
            continue
        if row.get("user_id") is None and row.get("sender_ids") != [uid]:
            continue
        episode = {k: _text(row.get(k)) for k in ("id", "subject", "summary", "timestamp")}
        episode["summary"] = episode["summary"] or _text(row.get("episode"))
        episode["facts"] = [_text(f.get("content")) for f in _rows(row, "atomic_facts")
                            if _text(f.get("content"))]
        out["episodes"].append(episode)
    owner = {**scope, "user_id": uid}
    for row in _rows(data, "profiles"):
        if not current(row, owner):
            continue
        profile = row.get("profile_data")
        summary = _text(profile.get("summary") if isinstance(profile, dict) else profile)
        if summary and summary.lower() != "(no summary)":
            out["profiles"].append({"id": _text(row.get("id")), "summary": summary})
    out["ok"] = True
    return out


def lookup(client, pool, config, uid, sid, query):
    """Search each source independently. Only the typed topic goes to shared indexes."""
    recent = pool.submit(client.working, uid, sid, query)
    history = pool.submit(client.search, uid, query)
    kb = pool.submit(client.knowledge, config["kb_id"], query) if config["knowledge"] else None
    agent = pool.submit(client.agent, config["agent_id"], query) if config["agent_id"] else None

    def disabled(message):
        return {"ok": False, "error": message, "items": [], "disabled": True}

    return {
        "user_id": uid,
        "working": working(recent.result(), client.scope, uid, sid),
        "personal": personal(history.result(), client.scope, uid),
        "knowledge": kb.result() if kb else disabled("Knowledge search is off in .env."),
        "agent": agent.result() if agent else disabled("Set EVEROS_AGENT_ID to recall cases and skills."),
    }
