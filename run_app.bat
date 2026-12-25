@echo off
setlocal
title GeoEcon Insight
cd /d "%~dp0"

echo Starting GeoEcon Insight...
echo.

where py >nul 2>nul
if not errorlevel 1 goto python_ok
python --version >nul 2>nul
if not errorlevel 1 goto python_ok
if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" goto python_ok

echo ERROR: Python 3 was not found.
echo Install Python 3.10 or newer, then run this file again.
echo During installation, enable "Add Python to PATH".
echo.
pause
exit /b 1

:python_ok
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js was not found. Install Node.js 18 or newer.
  pause
  exit /b 1
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  call npm --prefix frontend install
  if errorlevel 1 goto failed
)

start "GeoEcon Backend" /D "%~dp0backend" cmd /k call run_backend.bat
echo Waiting for backend API...
set "BACKEND_READY="
for /L %%i in (1,1,90) do (
  curl.exe -fsS "http://127.0.0.1:8000/api/health" >nul 2>nul && set "BACKEND_READY=1" && goto backend_ready
  timeout /t 2 /nobreak >nul
)
:backend_ready
if not defined BACKEND_READY (
  echo ERROR: Backend did not become ready. Check the GeoEcon Backend window.
  pause
  exit /b 1
)
start "GeoEcon Frontend" /D "%~dp0frontend" cmd /k npm.cmd run dev
echo Waiting for frontend...
set "FRONTEND_READY="
for /L %%i in (1,1,45) do (
  curl.exe -fsS "http://127.0.0.1:5173/" >nul 2>nul && set "FRONTEND_READY=1" && goto frontend_ready
  timeout /t 2 /nobreak >nul
)
:frontend_ready
if not defined FRONTEND_READY (
  echo ERROR: Frontend did not become ready. Check the GeoEcon Frontend window.
  pause
  exit /b 1
)
start "" "http://localhost:5173"

echo.
echo Frontend: http://localhost:5173
echo Backend:  http://127.0.0.1:8000/docs
exit /b 0

:failed
echo.
echo Startup failed. Check the error above.
pause
exit /b 1
