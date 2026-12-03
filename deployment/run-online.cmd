@echo off
setlocal
set "DSA_NODE=node"
if exist "%~dp0..\dsa-ops-v0.3\runtime\node.exe" set "DSA_NODE=%~dp0..\dsa-ops-v0.3\runtime\node.exe"
if exist "%~dp0..\..\dsa-ops-v0.3\runtime\node.exe" set "DSA_NODE=%~dp0..\..\dsa-ops-v0.3\runtime\node.exe"
"%DSA_NODE%" "%~dp0local-entry.mjs" %*
pause
