"""Exercise the native launcher and local HTTP API in an isolated copy with fake models."""

import hashlib
import io
import os
from pathlib import Path
import shutil
import site
import socket
import subprocess
import sys
import tempfile
import time

import numpy as np
import requests
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]


def copy_app(app):
    for file in ("bootstrap.py", "requirements.txt", ".env.example", "run.sh", "run.bat",
                 "web/index.html", "web/handoff.html", "web/handoff.js", "web/room.js", "web/replies.js",
                 "web/devices.html", "web/devices.js", "web/optical-stage.js", "web/device-art.js"):
        (app / file).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / file, app / file)
    (app / "server").mkdir()
    for file in (ROOT / "server").glob("*.py"):
        shutil.copy2(file, app / "server" / file.name)

    # Replace only model construction in this temporary package. Keep the app,
    # audio decoding, registry, request construction and HTTP server intact.
    with (app / "server" / "__init__.py").open("a", encoding="utf-8") as package:
        package.write("""
from types import SimpleNamespace
import numpy as np
from . import asr, voiceprint

voiceprint.Voiceprint = lambda *args: SimpleNamespace(embed=lambda wav: np.ones(192, dtype=np.float32))
asr.ASR = lambda *args: SimpleNamespace(transcribe=lambda wav: "Test transcript")
""")
    source = app / "3D-Speaker/speakerlab/models/campplus/DTDNN.py"
    source.parent.mkdir(parents=True)
    source.touch()
    # Simulate cached inference packages without installing or importing any of them.
    for name in ("torch", "torchaudio", "modelscope", "funasr", "transformers"):
        (app / (name + ".py")).touch()
    (app / ".venv").mkdir()
    digest = hashlib.sha256((app / "requirements.txt").read_bytes()).hexdigest()
    (app / ".venv/.deps_installed").write_text(digest)


def check_server(proc, base):
    with requests.Session() as http:
        http.trust_env = False
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            if proc.poll() is not None:
                raise RuntimeError(f"Launcher stopped with exit status {proc.returncode}")
            try:
                response = http.get(base + "/api/state", timeout=2)
                response.raise_for_status()
                state = response.json()
                if not state["status"]["loading"]:
                    break
            except requests.ConnectionError:
                pass
            time.sleep(0.25)
        else:
            raise TimeoutError("The test server did not become ready.")
        status = state["status"]
        assert status["voiceprint"]["ready"] and status["asr"]["ready"], status
        assert not status["everos"]["enabled"] and not state["speakers"]
        home = http.get(base, timeout=5).text
        assert "EverOS Voiceprint" in home and 'href="/devices"' in home
        assert "Device demos" in http.get(base + "/devices", timeout=5).text
        assert "Project handoff" in http.get(base + "/handoff", timeout=5).text
        assert "function initGL" in http.get(base + "/room.js", timeout=5).text
        assert 'id="voiceToggle"' in home and 'src="replies.js"' in home
        assert not status["reply"]["model_enabled"]
        for script in ("handoff.js", "devices.js", "optical-stage.js", "device-art.js", "replies.js"):
            response = http.get(base + "/" + script, timeout=5)
            response.raise_for_status()
            assert response.headers["Content-Type"].startswith("text/javascript")

        audio = io.BytesIO()
        sf.write(audio, 0.25 * np.sin(2 * np.pi * 440 * np.arange(64000) / 16000), 16000, format="WAV")
        files = {"audio": ("test.wav", audio.getvalue(), "audio/wav")}
        http.post(base + "/api/enroll", data={"user_id": "001"}, files=files, timeout=10).raise_for_status()
        for mode in ("remember", "ask"):
            response = http.post(base + "/api/utterance", data={"mode": mode}, files=files, timeout=10)
            response.raise_for_status()
            result = response.json()
            assert result["text"] == "Test transcript" and result["match"]["speaker_id"] == "001"
            assert not result["everos"]["sent"]
            assert "reply" not in result
            body = result["everos"]["request"]
            user_id = body["messages"][0]["sender_id"] if mode == "remember" else body["user_id"]
            assert user_id == "001"
        snapshot = http.get(base + "/api/handoff", timeout=5).json()
        assert [t["id"] for t in snapshot["turns"]] == ["001"]
        assert snapshot["backend"] == "offline"
        lookup = http.post(base + "/api/handoff/context", json={"user_id": "001", "query": "test"}, timeout=5)
        assert lookup.status_code == 409


def main():
    with tempfile.TemporaryDirectory() as tmp:
        app = Path(tmp) / "Voiceprint test"
        copy_app(app)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        # Supply the runner's test dependencies without inheriting user config.
        keep = ("PATH", "HOME", "USERPROFILE", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "TMPDIR",
                "COMSPEC", "PATHEXT", "APPDATA", "LOCALAPPDATA")
        env = {key: os.environ[key] for key in keep if key in os.environ}
        env.update(PYTHON=sys.executable, PYTHONPATH=os.pathsep.join(site.getsitepackages()),
                   PYTHONNOUSERSITE="1", PIP_NO_INDEX="1", VOICEPRINT_PORT=str(port))
        # Invoke from a different directory and exercise paths containing spaces.
        if os.name == "nt":
            command = [env["COMSPEC"], "/d", "/c", "call", str(app / "run.bat")]
        else:
            command = [str(app / "run.sh")]
        proc = subprocess.Popen(command, cwd=tmp, env=env)
        try:
            check_server(proc, f"http://127.0.0.1:{port}")
            assert (app / ".env").read_bytes() == (app / ".env.example").read_bytes()
            assert (app / "data/registry.json").is_file()
        finally:
            if proc.poll() is None:
                if os.name == "nt":
                    # cmd.exe and the venv redirector both have child processes.
                    subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], check=True)
                else:
                    proc.terminate()
                proc.wait(timeout=10)
        print("Launcher, HTTP, enrollment, local write preview and search preview passed.")


if __name__ == "__main__":
    main()
