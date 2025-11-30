@echo off
echo.
echo ================================================
echo   ?? Starting Xeno Platform Development
echo ================================================
echo.

cd /d "%~dp0"

echo ?? Installing dependencies...
call npm install

echo.
echo ?? Setting up backend...
cd backend
call npm install
call npx prisma generate
call npx prisma migrate dev --name init
call npx prisma db seed

echo.
echo ?? Setting up frontend...
cd ..\frontend
call npm install

echo.
echo ?? Starting servers...
echo.
echo Opening backend in new window...
start "Xeno Backend" cmd /k "cd /d %~dp0backend && npm run dev"

echo Opening frontend in new window...
start "Xeno Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ? Servers starting...
echo.
echo ?? Access your application at:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/api/v1/docs
echo   Health:   http://localhost:8000/api/v1/health
echo.
echo ?? Demo Login:
echo   Email:    admin@xeno.com
echo   Password: admin123
echo.
echo Press any key to open browser...
pause >nul

start http://localhost:3000

echo.
echo ? Xeno Platform is running!
echo Press any key to exit...
pause >nul