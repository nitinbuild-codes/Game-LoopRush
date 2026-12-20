@echo off
setlocal
cd /d "%~dp0"
echo Starting Loop Rush. Keep this window open while you play.
node tools\serve.mjs
echo.
echo The game server has stopped.
pause
