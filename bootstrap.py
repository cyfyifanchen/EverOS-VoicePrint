"""Install this demo's Python dependencies and CAM++ source on first launch."""
import hashlib
from importlib.util import find_spec
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
UPSTREAM = "https://github.com/modelscope/3D-Speaker.git"
REVISION = "065629c313eaf1a01c65c640c46d77e61e9607b4"
MODULES = ("fastapi", "uvicorn", "python_multipart", "dotenv", "requests", "numpy", "scipy",
           "soundfile", "torch", "torchaudio", "modelscope", "funasr", "transformers")


def check_python():
    if sys.maxsize <= 2**32 or not (3, 10) <= sys.version_info[:2] <= (3, 13):
        raise SystemExit(
            f"Unsupported Python at {sys.executable}. Use 64-bit Python 3.11. "
            "If .venv already exists, move it aside and run the launcher again."
        )


def require_git():
    if not shutil.which("git"):
        raise SystemExit("Install Git to fetch 3D-Speaker or set SPEAKER_REPO to an existing checkout.")


def install_packages():
    if Path(sys.prefix).resolve() != (ROOT / ".venv").resolve():
        raise SystemExit("Use run.sh or run.bat to install into this project's .venv.")
    requirements = ROOT / "requirements.txt"
    marker = ROOT / ".venv" / ".deps_installed"
    digest = hashlib.sha256(requirements.read_bytes()).hexdigest().encode()
    # Recreating a venv can leave its old marker behind. Avoid importing the ML stack here.
    if marker.is_file():
        if marker.read_bytes() == digest and all(map(find_spec, MODULES)):
            return
        marker.unlink()  # A failed repair must retry even if the missing module was installed.
    pip = [sys.executable, "-m", "pip", "install", "--disable-pip-version-check"]
    if sys.platform.startswith(("linux", "win")):
        # Only the matched inference wheels need the CPU index. Let the full
        # install below resolve their dependencies from the normal package index.
        subprocess.run(pip + ["--no-deps", "--index-url", "https://download.pytorch.org/whl/cpu",
                             "-c", str(requirements), "torch", "torchaudio"], check=True)
    subprocess.run(pip + ["-r", str(requirements)], check=True)
    subprocess.run([sys.executable, "-m", "pip", "check"], check=True)
    marker.write_bytes(digest)


def prepare_speaker():
    from dotenv import load_dotenv

    config = ROOT / ".env"
    if not config.exists():
        example = (ROOT / ".env.example").read_bytes()
        with config.open("xb") as stream:
            stream.write(example)
        if os.name == "posix":
            config.chmod(0o600)
    load_dotenv(config)
    path = ROOT / (os.environ.get("SPEAKER_REPO") or "3D-Speaker")
    if not path.exists() and path == ROOT / "3D-Speaker":
        require_git()
        # Leave the destination untouched when a fetch is interrupted.
        with tempfile.TemporaryDirectory(dir=ROOT / ".venv") as tmp:
            checkout = Path(tmp) / "3D-Speaker"
            subprocess.run(["git", "init", "-q", str(checkout)], check=True)
            git = ["git", "-C", str(checkout)]
            subprocess.run(git + ["fetch", "--depth=1", UPSTREAM, REVISION], check=True)
            subprocess.run(git + ["checkout", "-q", "--detach", REVISION], check=True)
            checkout.rename(path)
    if not (path / "speakerlab/models/campplus/DTDNN.py").is_file():
        raise SystemExit(f"CAM++ source not found in {path}. Check SPEAKER_REPO in .env.")


def main():
    check_python()
    if sys.argv[1:] == ["--create-venv"]:
        subprocess.run([sys.executable, "-m", "venv", ".venv"], cwd=ROOT, check=True)
        return
    # On a fresh checkout, detect missing Git before installing the large CPU wheels.
    if not os.environ.get("SPEAKER_REPO") and not (ROOT / ".env").exists() and not (ROOT / "3D-Speaker").exists():
        require_git()
    install_packages()
    prepare_speaker()


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        raise SystemExit(exc.returncode) from exc
