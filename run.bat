@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not defined PYTHON set "PYTHON=python"
if not exist ".venv\Scripts\python.exe" (
    "%PYTHON%" -m venv .venv || exit /b 1
)
".venv\Scripts\python.exe" bootstrap.py || exit /b 1
echo Open http://127.0.0.1:8765 in Chrome or Edge. The first run downloads speech models.
".venv\Scripts\python.exe" -m uvicorn server.app:app --host 127.0.0.1 --port 8765
exit /b %errorlevel%
