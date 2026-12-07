@echo off
rem ============================================
rem  教育系统智能体 - 全部服务一键启动
rem  本文件为 GBK 编码（中文Windows原生），请勿以UTF-8另存
rem  流程：清理旧进程 -> 向量服务(5001) -> 主后端(3000) -> 管理后端(3005) -> 管理前端(5176) -> 打开浏览器
rem ============================================
title 教育系统智能体 - 全部服务一键启动
setlocal

rem ===== 配置区（换机器时改这里）=====
set "PYTHON_EXE=D:\ano\envs\venv_ml\Scripts\python.exe"
set "EMBED_PORT=5001"
set "MAIN_PORT=3000"
set "ADMIN_PORT=3005"
set "ADMIN_FE_PORT=5176"
rem ==================================

set "BACKEND_DIR=%~dp0..\backend"
set "ADMIN_BE_DIR=%~dp0..\后台管理系统\backend"
set "ADMIN_FE_DIR=%~dp0..\后台管理系统\frontend"

echo ========================================
echo   教育系统智能体 - 全部服务一键启动
echo ========================================
echo.

rem ---- 0. 清理旧进程 ----
echo [0/5] 清理旧进程...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %EMBED_PORT%,%MAIN_PORT%,%ADMIN_PORT%,%ADMIN_FE_PORT%,5173 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }"
timeout /t 2 /nobreak >nul

rem ---- 1. Python 向量+重排服务 ----
echo [1/5] 启动 向量+重排服务（端口 %EMBED_PORT%）...
start "edu-embedding(%EMBED_PORT%)" /min cmd /c chcp 65001 ^>nul ^&^& cd /d %BACKEND_DIR% ^&^& %PYTHON_EXE% local_embedding_service.py
set /a tries=0
:wait_embed
timeout /t 2 /nobreak >nul
curl -s -o nul -m 2 http://localhost:%EMBED_PORT%/health
if %errorlevel%==0 goto embed_ok
set /a tries+=1
if %tries% lss 45 goto wait_embed
echo [警告] 向量服务 90 秒内未就绪，请查看 edu-embedding 窗口
goto start_backend
:embed_ok
echo        √ 向量服务已就绪

:start_backend
rem ---- 2. 主后端 ----
echo [2/5] 启动 主后端（端口 %MAIN_PORT%，含前台页面）...
start "edu-backend(%MAIN_PORT%)" /min cmd /c chcp 65001 ^>nul ^&^& cd /d %BACKEND_DIR% ^&^& node src/app.js
set /a tries=0
:wait_backend
timeout /t 2 /nobreak >nul
curl -s -o nul -m 2 http://localhost:%MAIN_PORT%/health
if %errorlevel%==0 goto backend_ok
set /a tries+=1
if %tries% lss 15 goto wait_backend
echo [警告] 主后端未就绪，请查看 edu-backend 窗口
goto start_admin_be
:backend_ok
echo        √ 主后端已就绪

:start_admin_be
rem ---- 3. 后台管理系统后端 ----
echo [3/5] 启动 后台管理系统后端（端口 %ADMIN_PORT%）...
start "edu-admin-be(%ADMIN_PORT%)" /min cmd /c chcp 65001 ^>nul ^&^& cd /d %ADMIN_BE_DIR% ^&^& node dist/index.js
set /a tries=0
:wait_admin_be
timeout /t 2 /nobreak >nul
curl -s -o nul -m 2 http://localhost:%ADMIN_PORT%/api/documents
if %errorlevel%==0 goto admin_be_ok
set /a tries+=1
if %tries% lss 10 goto wait_admin_be
echo [警告] 管理后端未就绪，请查看 edu-admin-be 窗口
goto start_admin_fe
:admin_be_ok
echo        √ 管理后端已就绪

:start_admin_fe
rem ---- 4. 后台管理系统前端 ----
echo [4/5] 启动 后台管理系统前端（端口 %ADMIN_FE_PORT%）...
start "edu-admin-fe(%ADMIN_FE_PORT%)" /min cmd /c chcp 65001 ^>nul ^&^& cd /d %ADMIN_FE_DIR% ^&^& npm run dev
set /a tries=0
:wait_admin_fe
timeout /t 2 /nobreak >nul
curl -s -o nul -m 2 http://localhost:%ADMIN_FE_PORT%/
if %errorlevel%==0 goto admin_fe_ok
set /a tries+=1
if %tries% lss 15 goto wait_admin_fe
echo [警告] 管理前端未就绪，请查看 edu-admin-fe 窗口
goto open_browser
:admin_fe_ok
echo        √ 管理前端已就绪

:open_browser
rem ---- 5. 打开浏览器 ----
echo [5/5] 打开浏览器...
timeout /t 1 /nobreak >nul
start http://localhost:%MAIN_PORT%
start http://localhost:%ADMIN_FE_PORT%

echo.
echo ========================================
echo   全部启动完成！
echo   ------------------------------------
echo   前台系统:     http://localhost:%MAIN_PORT%
echo   后台管理系统: http://localhost:%ADMIN_FE_PORT%
echo   测试账号:      S2201001 / 123456
echo   停止全部:      双击 stop_all.bat
echo ========================================
echo 本窗口可以关闭，服务在各自最小化窗口中运行
pause >nul
