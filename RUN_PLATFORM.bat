@echo off
setlocal
title PrimeStack Platform
color 0B
cd /d "%~dp0"

REM ============================================================
REM  RUN_PLATFORM.bat
REM  Called by start-primestack.bat (Stage 4) or run directly.
REM  Builds the latest API then starts both servers.
REM
REM  Ports (all above 9000):
REM    9009  Main API  (Fastify + all modules)
REM    9005  Dashboard (admin + merchant + agent + platform)
REM    9007  Rails port (config only)
REM    9008  ISO 20022 port (config only)
REM ============================================================

REM -- Port configuration -----------------------------------------
set "PORT=9009"
set "API_PORT=9009"
set "MULTI_PORTAL=true"
set "WEBSITE_PORT=9004"
set "MERCHANT_PORT=9005"
set "DASHBOARD_PORT=9005"
set "ADMIN_PORT=9006"
set "DASHBOARD_ORIGIN=http://localhost:9005"
set "MERCHANT_PORTAL_ORIGIN=http://localhost:9005"
set "RAILS_PORT=9007"
set "ISO20022_PORT=9008"

REM -- Webhook / inbound config -----------------------------------
set "INBOUND_WEBHOOK_MAX_TIMESTAMP_DRIFT_MS=300000"
set "INBOUND_FUNDING_ACCOUNT_PREFIX=SYSTEM-FUNDING"
set "T2T_NOTIFY_TIMEOUT_MS=5000"

REM -- Wise config ------------------------------------------------
set "WISE_VIRTUAL_ACCOUNTS_ENABLED=true"
set "WISE_VIRTUAL_ACCOUNT_PROVISIONING_ENABLED=true"

REM -- Network config ---------------------------------------------
set "TRUSTED_PROXIES="

echo.
echo  ============================================================
echo   PrimeStack Platform
echo.
echo   API        9009  ^| Dashboard  9005
echo   Rails      9007  ^| ISO 20022  9008
echo.
echo   Terminal:  EP022162  (PSM-4AA182A2)
echo   Recv IP:   217.165.19.223
echo   Key ID:    psk_ep022162_001
echo  ============================================================
echo.

REM -- Clear port 9009 if occupied --------------------------------
echo   Clearing port 9009...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":9009 " ^| findstr "LISTENING" 2^>nul') do (
    echo     Stopping PID %%a
    taskkill /F /PID %%a >nul 2>&1
)
echo.

REM -- Prisma client ----------------------------------------------
echo   Generating Prisma client...
call npm run prisma:generate
if errorlevel 1 (
    echo.
    echo   ERROR: Prisma client generation failed.
    timeout /t 15 /nobreak >nul
    exit /b 1
)
echo.

REM -- DB schema sync ---------------------------------------------
echo   Syncing database schema...
call npm run prisma:push
if errorlevel 1 (
    echo.
    echo   ERROR: prisma db push failed.
    echo          Make sure PostgreSQL is running (docker compose up -d).
    timeout /t 15 /nobreak >nul
    exit /b 1
)
echo.

REM -- Build TypeScript -------------------------------------------
echo   Building API (TypeScript -> dist)...
call npm run build
if errorlevel 1 (
    echo.
    echo   ERROR: TypeScript build failed. See errors above.
    timeout /t 15 /nobreak >nul
    exit /b 1
)
echo.

REM -- Start API + Dashboard in parallel --------------------------
echo   Starting API server on port 9009...
start "PrimeStack API :9009" /min cmd /c "cd /d "%~dp0" && node dist/server.js"

echo   Waiting for API to boot...
timeout /t 6 /nobreak >nul

echo   Starting Dashboard on port 9005...
start "PrimeStack Dashboard :9005" /min cmd /c "cd /d "%~dp0" && node start-dashboard.js"

echo.
echo  ============================================================
echo   Platform started. Keep this window open.
echo.
echo   API:          http://localhost:9009
echo   API Docs:     http://localhost:9009/docs
echo   Health:       http://localhost:9009/health
echo   Admin:        http://localhost:9005/login
echo   Merchant:     http://localhost:9005/merchant-login
echo   Agent:        http://localhost:9005/agent-portal
echo   Platform:     http://localhost:9005/platform
echo   Banks:        http://localhost:9005/platform/banks
echo   Treasury:     http://localhost:9009/treasury/dashboard
echo.
echo   T2T Transfer: POST http://localhost:9009/t2t/transfer
echo   T2T Ping:     POST http://localhost:9009/t2t/ping
echo   T2T Balance:  GET  http://localhost:9009/t2t/balance/EP022162
echo.
echo   Stop: stop-primestack.bat
echo  ============================================================
echo.

pause >nul
