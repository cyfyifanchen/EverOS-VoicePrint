@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
if not exist ".venv\Scripts\python.exe" (
    if defined PYTHON (
        "%PYTHON%" bootstrap.py --create-venv || exit /b 1
    ) else (
        py -3.11 --version >nul 2>&1
        if errorlevel 1 (
            python bootstrap.py --create-venv || exit /b 1
        ) else (
            py -3.11 bootstrap.py --create-venv || exit /b 1
        )
    )
)
".venv\Scripts\python.exe" bootstrap.py || exit /b 1
if not defined VOICEPRINT_PORT set "VOICEPRINT_PORT=8765"
echo Open http://127.0.0.1:%VOICEPRINT_PORT% in Chrome or Edge. The first run downloads speech models.
".venv\Scripts\python.exe" -m uvicorn server.app:app --host 127.0.0.1 --port "%VOICEPRINT_PORT%"
exit /b %errorlevel%
