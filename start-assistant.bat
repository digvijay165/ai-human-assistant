@echo off
title AI Work Assistant
cd /d "%~dp0"

echo Starting AI Work Assistant...
echo  - Make sure the Ollama app is running (model: qwen2.5:3b)
echo.

start "AI Assistant - Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "AI Assistant - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 6 /nobreak >nul
start "" http://localhost:3000/assistant
