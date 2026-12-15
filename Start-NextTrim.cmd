@echo off
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
where ffmpeg >nul 2>&1 || goto missing
where ffprobe >nul 2>&1 || goto missing
node launch.mjs
pause
exit /b
:missing
echo Install Node.js and FFmpeg including FFprobe on PATH. See README.md.
pause
