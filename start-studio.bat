@echo off
rem Starts NREL Engine. Keep this window open while you use it.
rem Tournament Manager:  http://127.0.0.1:5600/      Overlay Studio: /studio.html
rem Player:  http://127.0.0.1:5600/player.html?data=/api/snapshot   (used by the main system)
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
cd /d "%~dp0"
rem first start (or after an update): build the pages once
if not exist "dist\index.html" (call npm install && call npm run build) || (echo Building the pages failed. & pause & exit /b 1)
start "" http://127.0.0.1:5600/
node "%~dp0server.js"
pause
