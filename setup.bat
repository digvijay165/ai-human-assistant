@echo off
title AI Human Assistant - Setup
cd /d "%~dp0"

echo [1/4] Creating Python environment...
cd backend
if not exist venv py -3.12 -m venv venv || python -m venv venv
venv\Scripts\python.exe -m pip install --upgrade pip
venv\Scripts\python.exe -m pip install "fastapi>=0.104" "uvicorn[standard]>=0.24" python-multipart httpx pydantic python-dotenv aiofiles pypdf python-docx openpyxl playwright piper-tts websockets

echo [2/4] Installing Chromium for browser automation...
venv\Scripts\python.exe -m playwright install chromium

echo [3/4] Downloading Piper voices (English + Hindi, about 120 MB)...
if not exist voices mkdir voices
set H=https://huggingface.co/rhasspy/piper-voices/resolve/main
if not exist voices\en_US-ryan-medium.onnx (
  curl -L -o voices\en_US-ryan-medium.onnx %H%/en/en_US/ryan/medium/en_US-ryan-medium.onnx
  curl -L -o voices\en_US-ryan-medium.onnx.json %H%/en/en_US/ryan/medium/en_US-ryan-medium.onnx.json
)
if not exist voices\hi_IN-pratham-medium.onnx (
  curl -L -o voices\hi_IN-pratham-medium.onnx %H%/hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx
  curl -L -o voices\hi_IN-pratham-medium.onnx.json %H%/hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx.json
)
cd ..

echo [4/4] Installing frontend packages...
cd frontend
call npm install
cd ..

echo.
if not exist backend\.env copy backend\.env.example backend\.env >nul
echo Setup complete. Open backend\.env and paste your Groq key after GROQ_API_KEY=
echo   (free key at https://console.groq.com/keys)
echo Then double-click start-assistant.bat
pause
