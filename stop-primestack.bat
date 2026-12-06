@echo off
setlocal
title PrimeStack Switch - Shutdown
color 0C

REM ============================================================
REM  PrimeStack Switch - graceful shutdown
REM
REM  Stops:
REM    - API server on port 9009
REM    - Dashboard on port 9005
REM    - PostgreSQL and Redis Docker containers
REM
REM  Data volumes are always preserved.
REM
REM  Usage:
REM    stop-primestack.bat          (keep Docker volumes - fast restart)
REM    stop-primestack.bat prune    (also prune Docker cache + images)
REM ============================================================

echo.
echo  ============================================================
echo   Stopping PrimeStack Switch...
echo  ============================================================
echo.

REM Stop API server (port 9009)
echo   Stopping API server (port 9009)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9009 " ^| findstr "LISTENING" 2^>nul') do (
    echo     Stopping PID %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo   OK.

REM Stop Dashboard (port 9005)
echo   Stopping Dashboard (port 9005)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9005 " ^| findstr "LISTENING" 2^>nul') do (
    echo     Stopping PID %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo   OK.

REM Stop any tsx/node processes by window title
echo   Clearing any remaining platform windows...
taskkill /F /FI "WINDOWTITLE eq PrimeStack API :9009" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq PrimeStack Dashboard :9005" >nul 2>&1
taskkill /F /FI "WINDOWTITLE eq PrimeStack Platform" >nul 2>&1
echo   OK.
echo.

REM Stop Docker containers
echo   Stopping infrastructure (PostgreSQL + Redis)...
cd /d "%~dp0"
docker compose down >nul 2>&1
echo   OK: Docker containers stopped. Volumes preserved.
echo.

if /i "%~1"=="prune" (
    echo   Pruning unused Docker resources...
    docker system prune -f >nul 2>&1
    echo   OK: Docker cache cleared.
    echo.
) else (
    echo   Docker build cache kept. Run "stop-primestack.bat prune" to clear it.
    echo.
)

echo  ============================================================
echo   PrimeStack Switch stopped. Data is safe.
echo.
echo   To restart:  start-primestack.bat
echo  ============================================================
echo.
pause
