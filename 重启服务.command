#!/bin/bash
# 双击运行。只重启这个目录下的服务，避免误关其他服务和浏览器连接。
set -e
cd "$(dirname "$0")"
for pid in $(lsof -nP -tiTCP:8765 -sTCP:LISTEN || true); do
  if ! lsof -a -p "$pid" -d cwd -Fn | grep -Fxq "n$PWD" ||
     ! ps -p "$pid" -o command= | grep -Fq 'uvicorn server.app:app'; then
    echo "端口 8765 已被其他程序占用，请先关闭占用该端口的程序。"
    exit 1
  fi
  kill -TERM "$pid"
  for ((i=0; i<60; i++)); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.5
  done
  if kill -0 "$pid" 2>/dev/null; then
    echo "服务仍在处理请求，请稍后再试。"
    exit 1
  fi
done
(
  for ((i=0; i<120; i++)); do
    if curl -fsS --max-time 2 http://127.0.0.1:8765/api/state >/dev/null 2>&1; then
      open "http://localhost:8765"
      exit 0
    fi
    sleep 0.5
  done
) &
opener=$!
trap 'kill "$opener" 2>/dev/null || true' EXIT
bash run.sh
