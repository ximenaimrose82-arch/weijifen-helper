@echo off
chcp 65001 >nul
set "ROOT=%~dp0"
cd /d "%ROOT%server"
echo 正在启动「微积分助手」本地服务端...
start "微积分助手服务端" /min python app.py
timeout /t 3 >nul
start "" "%ROOT%index.html"
echo.
echo 服务端已在后台运行（窗口最小化）。关闭那个窗口即停止服务。
timeout /t 5 >nul
