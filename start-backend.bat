@echo off
setlocal EnableExtensions
chcp 65001 >nul
title AI Atlas 后台服务
cd /d "%~dp0"

if not defined PORT set "PORT=8787"
set "URL=http://127.0.0.1:%PORT%"
set "ADMIN_URL=%URL%/admin"

echo ============================================
echo   AI Atlas 本地后台服务
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Node.js，请先安装 Node.js 24 或更高版本。
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 npm，请检查 Node.js 安装。
  pause
  exit /b 1
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%URL%/api/health' -TimeoutSec 2; $j = $r.Content | ConvertFrom-Json; if ($j.service -eq 'ai-atlas-api') { exit 0 } else { exit 1 } } catch { exit 1 }"
if not errorlevel 1 (
  echo 后台服务已经在运行：
  echo   管理后台：%ADMIN_URL%
  echo.
  if /i not "%AI_ATLAS_NO_BROWSER%"=="1" start "" "%ADMIN_URL%"
  exit /b 0
)

if not exist "node_modules\" (
  echo 未找到依赖，正在执行 npm install...
  call npm install
  if errorlevel 1 (
    echo [错误] 依赖安装失败。
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo 未找到已构建的前端，正在执行 npm run build...
  call npm run build
  if errorlevel 1 (
    echo [错误] 前端构建失败。
    pause
    exit /b 1
  )
)

echo 正在启动后台服务...
echo   站点地址：%URL%
echo   管理后台：%ADMIN_URL%
echo   管理员账号：admin / admin123456
echo   如果启动时用环境变量 ADMIN_USERNAME / ADMIN_PASSWORD 改过，请用实际账号。
echo   按 Ctrl+C 停止服务。
echo.

if /i not "%AI_ATLAS_NO_BROWSER%"=="1" (
  start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process '%ADMIN_URL%'"
)

call npm start
if errorlevel 1 (
  echo.
  echo [错误] 后台服务异常退出。
  pause
)
endlocal
