#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  if [ -z "${PYTHON:-}" ]; then
    if command -v python3.11 >/dev/null; then PYTHON=python3.11; else PYTHON=python3; fi
  fi
  "$PYTHON" bootstrap.py --create-venv
fi
.venv/bin/python bootstrap.py
port=${VOICEPRINT_PORT:-8765}
echo "Open http://127.0.0.1:$port in Chrome or Edge. The first run downloads speech models."
exec .venv/bin/python -m uvicorn server.app:app --host 127.0.0.1 --port "$port"
