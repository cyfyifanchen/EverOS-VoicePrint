# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["everos==1.8.0", "requests>=2.31", "httpx>=0.27,<0.29"]
# ///
"""Record the public synthetic cases. Run with uv run scripts/capture_showcase.py."""
import argparse
import dataclasses
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
CASES = {
    "drive": (
        "还记得我的驾驶设置吗？",
        "记住我的驾驶设置，空调二十一度，打开座椅通风，导航避开高速。",
        "记住我的驾驶设置，空调二十三度，风量一档，导航优先走高速。",
    ),
    "release": (
        "上次会上，我负责跟进什么？",
        "我负责跟进安卓的崩溃率，连续二十四小时低于百分之零点五，再考虑扩大灰度。",
        "我负责跟进安卓十四的闪退，明早九点前对比全新安装和覆盖升级的结果。",
    ),
    "glasses": (
        "我的车停在哪个车位？",
        "记住我的车位，地下二层，十八号，靠近东侧电梯。",
        "记住我的车位，地下三层，二十六号，靠近西侧电梯。",
    ),
    "pc": (
        "上次的评审文稿，我看到哪一页了？",
        "记住我的评审文稿，停在第六页，下次核对各个版本的崩溃率。",
        "记住我的评审文稿，停在第八页，下次确认回滚负责人。",
    ),
    "robot": (
        "我的样件应该放在哪个交接区？",
        "我的样件放在左侧交接区，给右边的检测仪留出空间。",
        "我的样件放在右侧交接区，方便直接装入测试夹具。",
    ),
}
PEOPLE = [("001", "Maya"), ("002", "Jules")]


class Verbatim:
    """Replace only the extraction model. EverOS owns storage, indexing and search."""

    def __init__(self, task):
        self.task = task

    async def achat(self, messages, *, response_format, **kwargs):
        if self.task == "boundary":
            result = {"reasoning": "Wait for flush.", "boundaries": []}
        elif self.task == "language":
            result = {"language": "Chinese"}
        else:
            source = str(messages[-1].content)
            match = re.search(r'"content":\s*([^\r\n]+)', source)
            if not match:
                match = re.search(r"<episode_text>\s*(.*?)\s*</episode_text>", source, re.S)
            if not match:
                raise ValueError("Missing verbatim source")
            text = match.group(1).strip()
            result = {
                "episode": {"title": "发言记录", "content": text},
                "summary": {"summary": text},
                "atomic_fact": {"atomic_facts": {"atomic_fact": [text]}},
            }[self.task]
        return response_format.model_validate(result).model_dump_json()


def capture(client):
    traces = {}
    for case, (query, *lines) in CASES.items():
        traces[case] = {}
        for (uid, name), text in zip(PEOPLE, lines, strict=True):
            sid = f"{case}__{uid}"
            row = traces[case][uid] = {}
            row["add"] = client.add(sid, uid, name, text, time.time() * 1000)
            row["flush"] = client.flush(sid)
            assert row["add"]["ok"] and row["flush"]["ok"], row

    # Query only after all topics and both speakers are present in the same project.
    for case, (query, *lines) in CASES.items():
        for (uid, _), text in zip(PEOPLE, lines, strict=True):
            for _ in range(50):
                result = client.search(uid, query, top_k=1)
                assert result["ok"], result
                hits = result["response"]["data"]["episodes"]
                if hits and hits[0]["summary"] == text:
                    break
                time.sleep(0.2)
            assert len(hits) == 1 and hits[0]["summary"] == text, result
            assert hits[0]["user_id"] == uid and hits[0]["sender_ids"] == [uid], result
            traces[case][uid]["search"] = result
    return traces


def run(directory, serve):
    # No inherited API keys, endpoints or user registry. In-process ASGI only.
    os.chdir(directory)
    keep = {k: os.environ[k] for k in ("PATH", "SystemRoot", "LANG") if k in os.environ}
    os.environ.clear()
    os.environ.update(keep, HOME=directory, EVEROS_ROOT=directory, EVEROS_MEMORIZE__MODE="chat",
                      LANGFUSE_TRACING_ENABLED="false", EVEROS_LOGGING__LEVEL="WARNING")
    Path("ome.toml").write_text("[strategies.extract_user_profile]\nenabled=false\n"
                                "[strategies.split_episode_by_owner]\nenabled=false\n")
    from everos.config import load_settings
    from everos.entrypoints.api.app import create_app
    from everos.memory.deps import LLMClients
    from everos.service.bootstrap import Providers, build_application
    from fastapi.testclient import TestClient
    from server.everos import EverOS

    llms = LLMClients(**{f.name: Verbatim(f.name) for f in dataclasses.fields(LLMClients)})
    providers = Providers(llms=llms, multimodal_llm=None, embedding=None, rerank=None)
    settings = load_settings()
    app = build_application(settings, providers=providers)
    api = create_app(settings, application=app, cors_origins=["http://127.0.0.1:8766"])
    if serve:
        import uvicorn
        from fastapi.responses import HTMLResponse
        from fastapi.staticfiles import StaticFiles
        from starlette.middleware.trustedhost import TrustedHostMiddleware

        api.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1"])
        page = (ROOT / "showcase.html").read_text(encoding="utf-8")
        page = page.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-backend="everos">')

        @api.get("/showcase.html", response_class=HTMLResponse)
        @api.get("/", response_class=HTMLResponse)
        def home():
            return page

        api.mount("/web", StaticFiles(directory=ROOT / "web"))
        print("Open http://127.0.0.1:8766/#studio", flush=True)
        uvicorn.run(api, host="127.0.0.1", port=8766, access_log=False)
        return

    with TestClient(api) as http:
        client = EverOS("http://testserver", "", "/api/v2", "voiceprint_showcase", "default")
        client._local.session = http
        assert http.get("/health").json()["version"] == "1.8.0"
        return capture(client)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--serve", action="store_true", help="Serve a disposable local EverOS sandbox")
    parser.add_argument("--room", action="store_true", help="Record the original three-speaker room")
    args = parser.parse_args()
    if args.room:
        # The keyword index needs a shared topic for the short Chinese question.
        PEOPLE = [("001", "林月"), ("002", "周言"), ("003", "小满")]
        CASES = {"drinks": (
            "饮品偏好 我平时喝什么？",
            "饮品偏好 我喜欢喝热拿铁，不要加糖。",
            "饮品偏好 我一般喝冰美式，少冰。",
            "饮品偏好 我晚上只喝热乌龙茶。",
        )}
    saved = Path.cwd()
    with tempfile.TemporaryDirectory() as tmp:
        try:
            data = run(tmp, args.serve)
        finally:
            os.chdir(saved)
    if args.serve:
        sys.exit(0)
    path = ROOT / "web" / ("room-traces.json" if args.room else "everos-traces.json")
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Validated {len(CASES)*len(PEOPLE)} single-owner search results. Wrote {path}")
