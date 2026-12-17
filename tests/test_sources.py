"""Offline contract checks for the speaker, knowledge and agent search paths."""
import unittest
from unittest.mock import Mock, patch

import requests

from server.everos import EverOS


CLOUD = "https://api.evermind.ai"
LOCAL = "http://127.0.0.1:8000"
SCOPE = {"app_id": "app", "project_id": "team"}


class SourceSearchTests(unittest.TestCase):
    def setUp(self):
        patcher = patch.object(requests.Session, "post")
        self.post = patcher.start()
        self.addCleanup(patcher.stop)
        self.cloud = EverOS(CLOUD, "example-key", "/api/v2", **SCOPE)
        self.local = EverOS(LOCAL, "", "/api/v2", **SCOPE)

    def reply(self, data, status=200):
        response = Mock(status_code=status)
        response.json.return_value = data
        self.post.return_value = response

    def test_cloud_topics_use_library_scope_and_exclude_other_libraries(self):
        topic = {"id": "t42", "kb_id": "kb_1", "name": "Proofs", "content": "Send a PDF.",
                 "doc_id": "doc1", "document": {"title": "Print guide"}, "extras": "internal"}
        self.reply({"data": {"hits": [topic, {**topic, "kb_id": "other"}, {"id": "unowned"}]}})
        result = self.cloud.knowledge("kb_1", "proof")
        self.assertEqual(self.cloud._session().headers["Authorization"], "Bearer example-key")
        self.assertEqual(self.post.call_args.args[0], CLOUD + "/api/v2/knowledge_bases/kb_1/search")
        self.assertEqual(self.post.call_args.kwargs["json"], {
            "query": "proof", "method": "hybrid", "top_k": 5, "include": ["content"],
        })
        self.assertEqual(result, {"ok": True, "error": None, "items": [
            {"id": "t42", "title": "Proofs", "kind": "topic", "text": "Send a PDF.",
             "source": "Print guide", "doc_id": "doc1"},
        ]})

    def test_local_topics_use_project_scope_and_nested_document_id(self):
        topic = {"topic_id": "d_a123_1", "topic_name": "Proofs", "summary": "Send a PDF.",
                 "source": "guide.md", "content": None, "document": {"doc_id": "d_a123"}}
        self.reply({"data": {"hits": [topic, {**topic, "project_id": "other"}]}})
        result = self.local.knowledge("ignored", "proof")
        self.assertNotIn("Authorization", self.local._session().headers)
        self.assertEqual(self.post.call_args.args[0], LOCAL + "/api/v2/knowledge/search")
        self.assertEqual(self.post.call_args.kwargs["json"], {
            **SCOPE, "query": "proof", "method": "keyword", "top_k": 5, "include_content": True,
        })
        self.assertEqual(result["items"], [
            {"id": "d_a123_1", "title": "Proofs", "kind": "topic", "text": "Send a PDF.",
             "source": "guide.md", "doc_id": "d_a123"},
        ])

    def test_agent_owner_and_project_must_match_for_both_kinds(self):
        case = {**SCOPE, "id": "c1", "agent_id": "editor", "task_intent": "Proof",
                "key_insight": None, "approach": "Compare editions."}
        skill = {**SCOPE, "id": "s1", "agent_id": "editor", "name": "Print", "description": "Use A4."}
        self.reply({"data": {
            "agent_cases": [case, {**case, "app_id": "other"}, {**case, "agent_id": "other"}, None],
            "agent_skills": [skill, {**skill, "project_id": "other"}, {"agent_id": "editor", "id": "unscoped",
                                                                      "name": "hidden"}],
            "episodes": [{"summary": "private"}], "unprocessed_messages": [{"content": "private"}],
        }})
        for client, url, method in [(self.local, LOCAL, "keyword"), (self.cloud, CLOUD, "hybrid")]:
            with self.subTest(url=url):
                result = client.agent("editor", "print")
                self.assertEqual(self.post.call_args.args[0], url + "/api/v2/memory/search")
                self.assertEqual(self.post.call_args.kwargs["json"], {
                    **SCOPE, "agent_id": "editor", "query": "print", "method": method, "top_k": 5,
                })
                self.assertEqual(result, {"ok": True, "error": None, "items": [
                    {"kind": "case", "id": "c1", "title": "Proof", "text": "Compare editions.", "source": "editor"},
                    {"kind": "skill", "id": "s1", "title": "Print", "text": "Use A4.", "source": "editor"},
                ]})

    def test_working_requests_the_exact_session_and_preserves_the_envelope(self):
        response = {"data": {"unprocessed_messages": [{"sender_id": "lee", "content": "Proof"}]}}
        self.reply(response)
        result = self.local.working("lee", "room__lee", "proof")
        self.assertTrue(result["ok"])
        self.assertEqual(result["response"], response)
        self.assertEqual(self.post.call_args.args[0], LOCAL + "/api/v2/memory/search")
        self.assertEqual(self.post.call_args.kwargs["json"], {
            **SCOPE, "user_id": "lee", "filters": {"session_id": "room__lee"},
            "query": "proof", "method": "keyword", "top_k": 5,
        })

    def test_offline_or_invalid_source_never_sends_any_query(self):
        offline = EverOS(CLOUD, "", "/api/v2", **SCOPE)
        self.assertFalse(offline.working("lee", "room", "proof")["sent"])
        self.assertFalse(offline.knowledge("kb_1", "proof")["ok"])
        self.assertFalse(offline.agent("editor", "proof")["ok"])
        self.assertFalse(self.cloud.agent(" ", "proof")["ok"])
        for kb_id in ["", "..", "../memory", "a/b", "kb#1", "kb%2F1", "kb?"]:
            self.assertFalse(self.cloud.knowledge(kb_id, "proof")["ok"])
        self.post.assert_not_called()

    def test_provider_and_transport_errors_are_safe_and_distinct_from_no_matches(self):
        self.reply({"error": {"code": "PROVIDER_NOT_CONFIGURED", "message": "secret"}}, 422)
        result = self.local.knowledge("", "secret")
        self.assertFalse(result["ok"])
        self.assertIn("reranking", result["error"])
        self.assertNotIn("secret", str(result))
        self.reply({"data": {"hits": []}})
        self.assertEqual(self.local.knowledge("", "proof"), {"ok": True, "error": None, "items": []})
        self.reply({"data": {"agent_cases": "secret"}})
        self.assertFalse(self.cloud.agent("editor", "proof")["ok"])
        self.post.side_effect = requests.ConnectionError("secret")
        result = self.cloud.agent("editor", "secret")
        self.assertFalse(result["ok"])
        self.assertEqual(result["items"], [])
        self.assertNotIn("secret", str(result))

    def test_empty_prefix_omits_duplicate_slash(self):
        for prefix in ("", "/", "   "):
            with self.subTest(prefix=prefix):
                client = EverOS(LOCAL, "", prefix, **SCOPE)
                self.reply({"data": {"episodes": []}})
                result = client.search("lee", "coffee")
                self.assertTrue(result["ok"])
                self.assertEqual(result["endpoint"], "POST /memory/search")
                self.assertEqual(self.post.call_args.args[0], LOCAL + "/memory/search")

    def test_agent_allows_missing_or_null_optional_lists(self):
        case = {**SCOPE, "id": "c1", "agent_id": "editor", "task_intent": "Proof", "key_insight": "Check PDF."}
        for payload, expected in (
            ({"agent_cases": [case]}, [{"kind": "case", "id": "c1", "title": "Proof",
                                        "text": "Check PDF.", "source": "editor"}]),
            ({"agent_cases": None, "agent_skills": None}, []),
            ({}, []),
        ):
            with self.subTest(payload=payload):
                self.reply({"data": payload})
                self.assertEqual(self.cloud.agent("editor", "proof"),
                                 {"ok": True, "error": None, "items": expected})
