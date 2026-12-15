#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
  "${PYTHON:-python3}" -m venv .venv
fi
.venv/bin/python bootstrap.py
echo 'Open http://127.0.0.1:8765 in Chrome or Edge. The first run downloads speech models.'
exec .venv/bin/python -m uvicorn server.app:app --host 127.0.0.1 --port 8765
