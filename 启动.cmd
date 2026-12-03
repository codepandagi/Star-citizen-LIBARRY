@echo off
cd /d "%~dp0"
node restore-site-data.mjs
if errorlevel 1 goto end
node server.mjs
:end
pause
