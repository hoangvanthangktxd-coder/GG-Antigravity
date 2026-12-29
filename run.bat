@echo off
chcp 65001 >nul
echo ============================================================
echo   Antigravity & MCP Python Visual Guide (FastAPI Server)
echo ============================================================

cd /d "%~dp0"

set "PY_CMD="
python --version >nul 2>&1 && set "PY_CMD=python"
if not defined PY_CMD (
    py -3 --version >nul 2>&1 && set "PY_CMD=py -3"
)

if not defined PY_CMD (
    echo [LOI] Khong tim thay Python 3 tren may.
    echo Hay cai Python 3.10+ tu https://www.python.org/downloads/ va tich "Add python.exe to PATH".
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [1/3] Dang tao moi truong ao Python (.venv)...
    %PY_CMD% -m venv .venv
    if errorlevel 1 (
        echo [LOI] Tao moi truong ao that bai.
        pause
        exit /b 1
    )
)

echo [2/3] Dang kiem tra va cai dat thu vien FastAPI / Uvicorn...
".venv\Scripts\python.exe" -m pip install -q -r requirements.txt
if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai. Hay kiem tra ket noi mang.
    pause
    exit /b 1
)

echo [3/3] Dang khoi dong web tai http://127.0.0.1:8000 ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:8000"
".venv\Scripts\python.exe" -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload
pause
