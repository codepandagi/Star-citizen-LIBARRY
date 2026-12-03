@echo off
setlocal DisableDelayedExpansion
set "NODE_OPTIONS="
set "NODE_PATH="
chcp 65001 >nul
set "DSA_NODE=%~dp0runtime\node.exe"
if not exist "%DSA_NODE%" goto incomplete
if not exist "%~dp0launch-windows.mjs" goto incomplete
if not exist "%~dp0local.mjs" goto incomplete
if not exist "%~dp0ui\index.html" goto incomplete

"%DSA_NODE%" "%~dp0launch-windows.mjs"
set "DSA_EXIT_CODE=%ERRORLEVEL%"
if not "%DSA_EXIT_CODE%"=="0" echo Startup failed. Exit code %DSA_EXIT_CODE%.
pause
exit /b %DSA_EXIT_CODE%

:incomplete
echo Extract the entire DSA Ops Windows x64 ZIP before launching.
echo Keep launch-local.cmd, local.mjs, ui and runtime in the same folder.
pause
exit /b 1

