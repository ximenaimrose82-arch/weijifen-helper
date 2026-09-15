@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========== 微积分助手 · 部署包打包工具 ==========
echo.
echo 本脚本创建 SCF 部署所需的 DEPLOY.zip
echo 包含：scf_handler.py, sections.json, config.json
echo.
echo 前端文件（index.html + assets + vendor + data）需另外上传到 COS 或你的 Web 服务器。
echo.

rmdir /s /q _deploy >nul 2>&1
mkdir _deploy
copy server\scf_handler.py _deploy\index.py >nul
copy server\sections.json _deploy\ >nul

cd _deploy
python -c "
import json
c=json.load(open('index.py','r').read().split('# ---- 调用 DeepSeek')[0]) 2>/dev/null
"
python -c "import py_compile; py_compile.compile('index.py', dfile='index.py'); print('index.py 语法正确')"

rm -f ..\DEPLOY.zip ..\DEPLOY_STATIC.zip 2>nul
zip -r ..\DEPLOY.zip index.py sections.json >nul 2>&1

cd ..
echo --- DEPLOY.zip 内容 ---
unzip -l DEPLOY.zip 2>/dev/null | head -10
echo.
echo 大小: 
du -sh DEPLOY.zip
echo.
echo --- 部署步骤 ---
echo.
echo ┌──────────────────────────────────────────────────────────┐
echo │ 部署前准备：  静态文件需要独立托管                         │
echo │ 方案 A（推荐）：上传到腾讯云 COS 并开启静态网站             │
echo │ 方案 B：继续用本机开发服务器（局域网可用）                  │
echo └──────────────────────────────────────────────────────────┘
