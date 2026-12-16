#!/bin/bash
# macOS Finder shortcut. Only restart a server from this checkout.
set -e
cd "$(dirname "$0")/.."
for pid in $(lsof -nP -tiTCP:8765 -sTCP:LISTEN || true); do
  if ! lsof -a -p "$pid" -d cwd -Fn | grep -Fxq "n$PWD" ||
     ! ps -p "$pid" -o command= | grep -Fq 'uvicorn server.app:app'; then
    echo "Port 8765 is in use by another application. Close it and try again."
    exit 1
  fi
  kill -TERM "$pid"
  for ((i=0; i<60; i++)); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.5
  done
  if kill -0 "$pid" 2>/dev/null; then
    echo "The server is still processing requests. Try again in a moment."
    exit 1
  fi
done
(
  for ((i=0; i<120; i++)); do
    if curl -fsS --max-time 2 http://127.0.0.1:8765/api/state >/dev/null 2>&1; then
      open "http://127.0.0.1:8765"
      exit 0
    fi
    sleep 0.5
  done
) &
opener=$!
trap 'kill "$opener" 2>/dev/null || true' EXIT
VOICEPRINT_PORT=8765 bash run.sh
