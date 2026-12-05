@echo off
REM Starts the backend (FastAPI) and the frontend (React) in two windows.
start "AI Copilot Studio - Backend" cmd /k "cd /d %~dp0backend && venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"
start "AI Copilot Studio - Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 >nul
start http://localhost:5173
