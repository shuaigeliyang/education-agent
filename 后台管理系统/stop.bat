@echo off
chcp 65001 > nul
title Admin Panel - Stop Services

echo ========================================
echo   教育系统智能体 - 后台管理系统
echo   Stop All Services
echo ========================================
echo.

echo [1/2] Stopping backend (port 3005)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3005.*LISTENING"') do (
    powershell -Command "Stop-Process -Id %%a -Force -ErrorAction SilentlyContinue"
)
echo        Done (or not running)

echo.

echo [2/2] Stopping frontend (port 5176)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5176.*LISTENING"') do (
    powershell -Command "Stop-Process -Id %%a -Force -ErrorAction SilentlyContinue"
)
echo        Done (or not running)

echo.
echo ========================================
echo   All services stopped!
echo ========================================
echo.
pause
