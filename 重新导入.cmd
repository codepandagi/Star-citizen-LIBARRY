@echo off
cd /d "%~dp0"
echo 请先关闭正在运行的资料库服务。
node rebuild.mjs "..\DSA资料库"
pause
