@echo off
title Xeno Platform Launcher

echo.
echo ================================================
echo   ?? Xeno Platform - Starting Servers
echo ================================================
echo.

cd /d "%~dp0"

echo ?? Checking dependencies...
if not exist "backend\node_modules" (
    echo Installing backend dependencies...
    cd backend
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

echo.
echo ?? Setting up database...
cd backend
call npx prisma generate >nul 2>&1
call npx prisma db push >nul 2>&1
echo Database ready!

echo.
echo ?? Starting servers...
echo.

echo Starting backend server...
start "Xeno Backend Server" cmd /k "cd /d %~dp0backend && echo Starting backend... && npm run dev"

timeout /t 3 >nul

echo Starting frontend server...
start "Xeno Frontend Server" cmd /k "cd /d %~dp0frontend && echo Starting frontend... && npm run dev"

echo.
echo ? Servers are starting in separate windows!
echo.
echo ?? Access URLs:
echo    Frontend: http://localhost:3000
echo    Backend:  http://localhost:8000
echo    Health:   http://localhost:8000/api/v1/health
echo.
echo ?? Demo Login:
echo    Email:    admin@xeno.com
echo    Password: admin123
echo.
echo ??  Wait 30-60 seconds for servers to start...
echo.

timeout /t 5 >nul
echo ?? Opening browser...
start http://localhost:3000

echo.
echo ?? Check the server windows for logs and errors.
echo ? Close those windows to stop the servers.
echo.
echo Press any key to exit this launcher...
pause >nul