@echo off
echo Starting SMART CNG CONNECT Backend (Flask) and Frontend (Vite)...
start "SMART CNG Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe app.py"
timeout /t 2 > nul
start "SMART CNG Frontend" cmd /k "cd /d %~dp0frontend && set PATH=C:\Program Files\nodejs;%PATH% && npm.cmd run dev"
echo Both servers are starting! Open http://localhost:5173 in your browser.
