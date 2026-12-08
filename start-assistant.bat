@echo off
title AI Work Assistant
cd /d "%~dp0"

echo Starting AI Work Assistant...
if not exist backend\.env (
  echo  ! No backend\.env found. Copy backend\.env.example to backend\.env and add your GROQ_API_KEY.
) else (
  echo  - Using Groq. Needs an internet connection.
)
echo.

start "AI Assistant - Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "AI Assistant - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 6 /nobreak >nul
start "" http://localhost:3000/assistant
