@echo off
cd /d "%~dp0"
set "DSA_NODE=node"
if exist "runtime\node.exe" set "DSA_NODE=runtime\node.exe"
"%DSA_NODE%" restore-site-data.mjs
if errorlevel 1 goto end
"%DSA_NODE%" start-offline.mjs
:end
pause
