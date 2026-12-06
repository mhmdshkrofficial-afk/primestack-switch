@echo off
setlocal EnableDelayedExpansion
title PrimeStack Switch
color 0B
mode con: cols=100 lines=50

REM ============================================================
REM  PrimeStack Switch - one-click launcher
REM
REM  Stages:
REM    1. Verify Docker Desktop is installed and the engine is up.
REM    2. Start host infrastructure (PostgreSQL + Redis).
REM    3. Generate Prisma client + sync DB schema.
REM    4. Start the local platform:
REM         API        9009
REM         Dashboard  9005  (merchant + admin + agent + platform)
REM
REM  All ports are above 9000.
REM
REM  Usage:
REM    start-primestack.bat            Fast start (uses cache)
REM    start-primestack.bat rebuild    Force prisma push + fresh build
REM
REM  Credentials (development):
REM    Admin:    admin@primestack.io  /  Admin191@prime
REM    API Key:  psk_ep022162_001
REM    Terminal: EP022162  (M/S.UNITED SOLAR AND WIND POWER TECHNOLOGIES)
REM    Recv IP:  217.165.19.223
REM ============================================================

set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

set "REBUILD=0"
if /i "%~1"=="rebuild"   set "REBUILD=1"
if /i "%~1"=="--rebuild" set "REBUILD=1"

echo.
echo  ============================================================
echo   PrimeStack Switch - Payment Platform
echo   API 9009  ^|  Dashboard 9005  ^|  Postgres 5432  ^|  Redis 6379
echo  ============================================================
echo.

REM -- Stage 1: Docker -----------------------------------------------
echo [1/4] Checking Docker...
where docker >nul 2>&1
if errorlevel 1 (
    if exist "%ProgramFiles%\Docker\Docker\resources\bin\docker.exe" set "PATH=%ProgramFiles%\Docker\Docker\resources\bin;%PATH%"
    if exist "%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin\docker.exe" set "PATH=%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin;%PATH%"
    where docker >nul 2>&1
)
docker --version >nul 2>&1
if errorlevel 1 (
    echo   ERROR: Docker was not found. Install Docker Desktop and try again.
    goto :fail
)

echo   Waiting for the Docker engine...
set /a dockerTries=0
:dockerwait
docker info >nul 2>&1
if not errorlevel 1 goto :dockerready
set /a dockerTries+=1
if !dockerTries! GEQ 30 (
    echo   ERROR: Docker engine did not start within 60 seconds.
    echo          Open Docker Desktop manually and run this again.
    goto :fail
)
timeout /t 2 /nobreak >nul
goto :dockerwait
:dockerready
echo   OK: Docker engine is running.
echo.

REM -- Stage 2: Infrastructure ----------------------------------------
echo [2/4] Starting PostgreSQL and Redis...
pushd "%ROOT%"
docker compose up -d postgres redis >nul 2>&1
echo   Waiting for databases to become healthy...
call :waitHealthy primestack-postgres 60
call :waitHealthy primestack-redis    60
popd
echo.

REM -- Stage 3: Prisma + DB -------------------------------------------
echo [3/4] Setting up database...
pushd "%ROOT%"

echo   Generating Prisma client...
call npm run prisma:generate >nul 2>&1
if errorlevel 1 (
    echo   ERROR: Prisma client generation failed.
    goto :fail
)
echo   OK: Prisma client generated.

echo   Syncing database schema...
call npm run prisma:push >nul 2>&1
if errorlevel 1 (
    echo   ERROR: Database schema sync failed. Is PostgreSQL running?
    goto :fail
)
echo   OK: Database schema in sync.
popd
echo.

REM -- Stage 4: Local platform ----------------------------------------
echo [4/4] Starting the local platform...
cd /d "%ROOT%"

REM Kill any stale processes on our ports
echo   Clearing ports 9005 and 9009...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9009 " ^| findstr "LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9005 " ^| findstr "LISTENING" 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)

REM Start API server (port 9009)
echo   Starting API server on port 9009...
start "PrimeStack API :9009" /min cmd /c "cd /d "%ROOT%" && npm run dev"

REM Give the API 5 seconds to boot before starting the dashboard
timeout /t 5 /nobreak >nul

REM Start dashboard (port 9005)
echo   Starting Dashboard on port 9005...
start "PrimeStack Dashboard :9005" /min cmd /c "cd /d "%ROOT%" && node start-dashboard.js"

REM Wait for both to become healthy
echo   Waiting for platform to become healthy...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$deadline = (Get-Date).AddMinutes(3); ^
     do { ^
       $ok9009 = $false; $ok9005 = $false; ^
       try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:9009/health' -TimeoutSec 3; $ok9009 = $true } catch {}; ^
       try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:9005/health' -TimeoutSec 3; $ok9005 = $true } catch {}; ^
       if ($ok9009 -and $ok9005) { exit 0 }; ^
       Start-Sleep -Seconds 3 ^
     } while ((Get-Date) -lt $deadline); exit 1"

if errorlevel 1 (
    echo   WARNING: one or more services did not report healthy in time.
    echo            Check the minimised windows for errors.
) else (
    echo   OK: API and Dashboard are healthy.
)

REM Audible ready cue
powershell -NoProfile -Command "[console]::beep(800,200); Start-Sleep -m 150; [console]::beep(1000,200); Start-Sleep -m 150; [console]::beep(1200,400)" 2>nul

echo.
echo  ============================================================
echo   PRIMESTACK SWITCH IS RUNNING
echo.
echo   API Server (port 9009):
echo     Health:      http://localhost:9009/health
echo     API Docs:    http://localhost:9009/docs
echo     T2T API:     http://localhost:9009/t2t/ping
echo.
echo   Dashboard (port 9005):
echo     Admin:       http://localhost:9005/login
echo     Merchant:    http://localhost:9005/merchant-login
echo     Agent:       http://localhost:9005/agent-portal
echo     Platform:    http://localhost:9005/platform
echo     Platform/Banks: http://localhost:9005/platform/banks
echo.
echo   Terminal EP022162:
echo     Key ID:   psk_ep022162_001
echo     Recv IP:  217.165.19.223
echo     Merchant: PSM-4AA182A2
echo.
echo   Infrastructure:
echo     PostgreSQL:  localhost:5432  (Docker: primestack-postgres)
echo     Redis:       localhost:6379  (Docker: primestack-redis)
echo.
echo   Stop: stop-primestack.bat
echo  ============================================================
echo.

REM Open key pages in browser
start "" "http://localhost:9009/health"
start "" "http://localhost:9005/login"

echo   Browser tabs opened. Keep this window open.
echo   Press any key to stop the platform...
pause >nul

REM Graceful shutdown on key press
echo.
echo   Shutting down...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9009 " ^| findstr "LISTENING" 2^>nul') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9005 " ^| findstr "LISTENING" 2^>nul') do taskkill /F /PID %%a >nul 2>&1
echo   Platform stopped.
pause >nul
exit /b 0

REM -- Subroutine: wait until a container reports healthy -------------
:waitHealthy
set "CONTAINER=%~1"
set /a "MAXSEC=%~2"
set /a "elapsed=0"
:healthloop
set "HSTAT="
for /f "usebackq tokens=*" %%s in (`docker inspect -f "{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}" %CONTAINER% 2^>nul`) do set "HSTAT=%%s"
if /i "!HSTAT!"=="healthy" (
    echo   OK: %CONTAINER% is healthy.
    exit /b 0
)
set /a elapsed+=2
if !elapsed! GEQ %MAXSEC% (
    echo   WARNING: %CONTAINER% not healthy after %MAXSEC%s ^(status: !HSTAT!^).
    exit /b 0
)
timeout /t 2 /nobreak >nul
goto :healthloop

:fail
echo.
echo   Startup aborted. Fix the issue above and run this script again.
echo.
pause
exit /b 1
