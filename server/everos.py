"""Minimal EverOS v2 client using the request fields from everos-cloud 1.3.0."""
import threading

import requests


class EverOS:
    def __init__(self, base_url: str, api_key: str, prefix: str, app_id: str, project_id: str):
        self.base = (base_url or "").rstrip("/")
        self.key = api_key or ""
        self.prefix = "/" + prefix.strip("/")
        self.scope = {"app_id": app_id, "project_id": project_id}
        is_cloud = "api.evermind.ai" in self.base
        # Require a key for EverOS Cloud. Custom endpoints can accept unauthenticated requests.
        self.enabled = bool(self.base) and (bool(self.key) or not is_cloud)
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
                if path == "/memory/add" and out["ok"]:
                    out["ok"] = (r.status_code == 200 and data.get("message_count") == len(body["messages"])
                                 and data.get("status") in ("accumulated", "extracted"))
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
        return self._post("/memory/search", {"user_id": user_id, "query": query, "method": "hybrid",
                                             "top_k": top_k, "include_profile": True})

    def get(self, user_id, memory_type="episode"):
        return self._post("/memory/get", {"user_id": user_id, "memory_type": memory_type, "page_size": 20})

    def delete_user(self, user_id):
        return self._post("/memory/delete", {"user_id": user_id})
