@echo off
rem 教育系统智能体 - 停止全部服务（本文件为 GBK 编码，请勿以UTF-8另存）
title 教育系统智能体 - 停止全部服务
echo 正在停止全部服务...

powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5001,3000,5173,3005,5176 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }"

echo.
echo 已停止以下端口的服务：
echo   5001  向量+重排服务
echo   3000  主后端（含前台页面）
echo   5173  前台开发服务器（若在运行）
echo   3005  后台管理系统后端
echo   5176  后台管理系统前端
echo.
pause
