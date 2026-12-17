"""EverOS v2 memory requests for Cloud and self-hosted servers."""
import re
import threading
from urllib.parse import urlsplit

import requests


def _text(value):
    return value.strip() if isinstance(value, str) else ""


def _source_result(items=None, error=None):
    return {"ok": error is None, "error": error, "items": items or []}


def _source_error(result, knowledge=False):
    """Use local messages only. An upstream failure can echo credentials or query text."""
    if not result.get("sent"):
        return "EverOS is not configured."
    response = result.get("response")
    error = response.get("error") if isinstance(response, dict) else None
    if isinstance(error, dict) and error.get("code") == "PROVIDER_NOT_CONFIGURED":
        if knowledge:
            return "Knowledge search requires embedding and reranking providers on the EverOS server."
        return "Configure the search provider on the EverOS server or use keyword search."
    return {
        401: "Check the EverOS API key.",
        403: "Check access to this source and the EverOS v2 API.",
        404: "This EverOS source could not be found.",
        422: "EverOS rejected the search parameters.",
        429: "EverOS reached its rate limit or quota.",
        503: "EverOS search is temporarily unavailable.",
    }.get(result.get("status_code"), "Could not retrieve results from EverOS.")


class EverOS:
    def __init__(self, base_url: str, api_key: str, prefix: str, app_id: str, project_id: str,
                 search_method: str = "auto"):
        self.base = (base_url or "").strip().rstrip("/")
        self.key = (api_key or "").strip()
        clean_prefix = (prefix or "").strip().strip("/")
        self.prefix = f"/{clean_prefix}" if clean_prefix else ""
        self.scope = {"app_id": app_id, "project_id": project_id}
        is_cloud = (urlsplit(self.base).hostname or "").rstrip(".") == "api.evermind.ai"
        self.enabled = bool(self.base) and (bool(self.key) or not is_cloud)
        self.backend = ("cloud" if is_cloud else "self-hosted") if self.enabled else "offline"
        # The basic open-source setup has lexical search but no embedding provider.
        method = search_method.strip().lower()
        if method not in {"auto", "keyword", "hybrid", "vector", "agentic"}:
            raise ValueError("EVEROS_SEARCH_METHOD must be auto, keyword, hybrid, vector or agentic.")
        self.search_method = ("hybrid" if is_cloud else "keyword") if method == "auto" else method
        self._local = threading.local()

    def _session(self):
        # Reuse connections within each worker. Keep mutable session state local to the thread.
        if not hasattr(self._local, "session"):
            session = requests.Session()
            if self.key:
                session.headers["Authorization"] = f"Bearer {self.key}"
            self._local.session = session
        return self._local.session

    def _post(self, path: str, body: dict, *, scoped=True) -> dict:
        if scoped:
            body = {**self.scope, **body}
        out = {"endpoint": f"POST {self.prefix}{path}", "request": body, "sent": False}
        if not self.enabled:
            out["note"] = "EverOS is not configured. This request stayed on your device."
            return out
        try:
            r = self._session().post(self.base + self.prefix + path, json=body, timeout=(5, 60))
            out.update(sent=True, status_code=r.status_code, ok=False)
            try:
                response = r.json()
            except ValueError:
                out.update(response=r.text[:500], error="EverOS returned an invalid JSON response.")
                return out
            out["response"] = response
            if isinstance(response, dict) and 200 <= r.status_code < 300:
                data = response.get("data")
                out["ok"] = (isinstance(data, dict) and response.get("error") in (None, "", "OK")
                             and response.get("status", 0) in (0, "success", "ok")
                             and response.get("success") is not False)
                if r.status_code == 202 and out["ok"] and data.get("status") == "queued":
                    out.update(ok=False, queued=True,
                               error="Queued by EverOS. Check processing status before retrying.")
                    return out
                if path == "/memory/add" and out["ok"]:
                    out["ok"] = (r.status_code == 200 and data.get("message_count") == len(body["messages"])
                                 and data.get("status") in ("accumulated", "extracted"))
                if path == "/memory/flush" and out["ok"]:
                    out["ok"] = r.status_code == 200 and data.get("status") in ("extracted", "no_extraction")
            if not out["ok"]:
                out["error"] = "EverOS did not confirm the request."
        except requests.RequestException as e:
            out.update(sent=True, ok=False, error=str(e))
        return out

    def add(self, session_id, sender_id, sender_name, content, ts_ms):
        msg = {"sender_id": sender_id, "sender_name": sender_name, "role": "user",
               "timestamp": int(ts_ms), "content": content}
        # Wait for write confirmation. Memory extraction can finish later.
        return self._post("/memory/add", {"session_id": session_id, "messages": [msg], "async_mode": False})

    def flush(self, session_id):
        return self._post("/memory/flush", {"session_id": session_id})

    def search(self, user_id, query, top_k=5):
        return self._post("/memory/search", {"user_id": user_id, "query": query, "method": self.search_method,
                                             "top_k": top_k, "include_profile": True})

    def working(self, user_id, session_id, query):
        # The buffer is session-wide. Callers must still filter each message by sender.
        return self._post("/memory/search", {
            "user_id": user_id, "query": query, "method": self.search_method,
            "top_k": 5, "filters": {"session_id": session_id},
        })

    def knowledge(self, kb_id, query):
        """Search one Cloud library or the self-hosted project's knowledge index."""
        cloud = self.backend == "cloud"
        method = "hybrid" if self.search_method == "agentic" else self.search_method
        body = {"query": query, "method": method, "top_k": 5}
        if cloud:
            if not isinstance(kb_id, str) or not re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9_.-]*", kb_id):
                return _source_result(error="Set a valid EverOS Cloud knowledge base ID.")
            # Cloud uses the library ID alone, without memory app/project fields.
            result = self._post(f"/knowledge_bases/{kb_id}/search", {**body, "include": ["content"]},
                                scoped=False)
        else:
            result = self._post("/knowledge/search", {**body, "include_content": True})
        if not result.get("ok"):
            return _source_result(error=_source_error(result, knowledge=True))
        hits = result["response"]["data"].get("hits")
        if not isinstance(hits, list):
            return _source_result(error="EverOS returned an invalid knowledge search result.")
        items = []
        for hit in hits[:5]:
            if not isinstance(hit, dict):
                continue
            if cloud and hit.get("kb_id") != kb_id:
                continue
            if not cloud and any(hit.get(k, v) != v for k, v in self.scope.items()):
                continue
            topic_id = _text(hit.get("id" if cloud else "topic_id"))
            title = _text(hit.get("name" if cloud else "topic_name"))
            if not topic_id or not title:
                continue
            doc = hit["document"] if isinstance(hit.get("document"), dict) else {}
            item = {"kind": "topic", "id": topic_id, "title": title,
                    "text": _text(hit.get("content")) or _text(hit.get("summary")),
                    "source": _text(doc.get("title")) or _text(hit.get("source"))}
            doc_id = _text(hit.get("doc_id")) if cloud else _text(doc.get("doc_id"))
            if doc_id:
                item["doc_id"] = doc_id
            items.append(item)
        return _source_result(items)

    def agent(self, agent_id, query):
        """Retrieve only cases and skills attributed to this agent in this project."""
        if not _text(agent_id):
            return _source_result(error="Set an EverOS agent ID.")
        result = self._post("/memory/search", {
            "agent_id": agent_id, "query": query, "method": self.search_method, "top_k": 5,
        })
        if not result.get("ok"):
            return _source_result(error=_source_error(result))
        data = result["response"]["data"]
        owner = {**self.scope, "agent_id": agent_id}
        items = []
        for kind, title_key, body_key, fallback in (
            ("case", "task_intent", "key_insight", "approach"),
            ("skill", "name", "description", "content"),
        ):
            hits = data.get(f"agent_{kind}s")
            if hits is None:
                hits = []
            elif not isinstance(hits, list):
                return _source_result(error="EverOS returned an invalid agent search result.")
            for hit in hits[:5]:
                if not isinstance(hit, dict) or any(hit.get(k) != v for k, v in owner.items()):
                    continue
                item_id, title = _text(hit.get("id")), _text(hit.get(title_key))
                if item_id and title:
                    items.append({"kind": kind, "id": item_id, "title": title, "source": agent_id,
                                  "text": _text(hit.get(body_key)) or _text(hit.get(fallback))})
        return _source_result(items)

    def get(self, user_id, memory_type="episode"):
        return self._post("/memory/get", {"user_id": user_id, "memory_type": memory_type, "page_size": 20})

    def delete_user(self, user_id):
        return self._post("/memory/delete", {"user_id": user_id})
