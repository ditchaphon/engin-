@echo off
rem Starts ROV Overlay Studio (web). Keep this window open while you use the studio.
rem Studio:  http://127.0.0.1:5600/
rem Player:  http://127.0.0.1:5600/player.html?data=/api/snapshot   (used by the main system)
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this again. & pause & exit /b 1)
start "" http://127.0.0.1:5600/
node "%~dp0server.js"
pause
