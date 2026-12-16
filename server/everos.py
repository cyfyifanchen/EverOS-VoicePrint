"""EverOS v2 memory requests for Cloud and self-hosted servers."""
import threading
from urllib.parse import urlsplit

import requests


class EverOS:
    def __init__(self, base_url: str, api_key: str, prefix: str, app_id: str, project_id: str,
                 search_method: str = "auto"):
        self.base = (base_url or "").strip().rstrip("/")
        self.key = (api_key or "").strip()
        self.prefix = "/" + prefix.strip("/")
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

    def _post(self, path: str, body: dict) -> dict:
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

    def get(self, user_id, memory_type="episode"):
        return self._post("/memory/get", {"user_id": user_id, "memory_type": memory_type, "page_size": 20})

    def delete_user(self, user_id):
        return self._post("/memory/delete", {"user_id": user_id})
