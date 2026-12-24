@echo off
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0"
echo Starting AI Sprint Hub on http://localhost:5173 ...
start "" http://localhost:5173
npm.cmd run dev
