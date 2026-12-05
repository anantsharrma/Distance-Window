@echo off
setlocal
cd /d "%~dp0"
title The Distance Window V1.5
where py >nul 2>&1
if errorlevel 1 (set "PY=python") else (set "PY=py -3")
if not exist .venv\Scripts\python.exe %PY% -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto fail
.venv\Scripts\python.exe server.py --port 8315 --open-browser
if errorlevel 1 goto fail
exit /b 0
:fail
echo Setup or server failed. See the error above.
pause
