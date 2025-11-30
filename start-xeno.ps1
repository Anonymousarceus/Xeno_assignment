# Xeno Platform - Development Startup Script

Write-Host "?? Starting Xeno Platform Development Environment..." -ForegroundColor Green

# Change to project directory
Set-Location "C:\Users\gamer\Desktop\Xeno"

Write-Host "?? Installing dependencies..." -ForegroundColor Yellow

# Install root dependencies
npm install --silent

# Install backend dependencies
Set-Location backend
npm install --silent

Write-Host "??? Setting up database..." -ForegroundColor Yellow

# Generate Prisma client and run migrations
npx prisma generate
npx prisma migrate dev --name init

Write-Host "?? Seeding database..." -ForegroundColor Yellow
npx prisma db seed

# Start backend in background
Write-Host "?? Starting backend server..." -ForegroundColor Yellow
Start-Process PowerShell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\gamer\Desktop\Xeno\backend'; npm run dev" -WindowStyle Normal

# Start frontend
Set-Location "..\frontend"
npm install --silent

Write-Host "?? Starting frontend server..." -ForegroundColor Yellow
Start-Process PowerShell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\gamer\Desktop\Xeno\frontend'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "? Xeno Platform is starting up!" -ForegroundColor Green
Write-Host ""
Write-Host "?? Access Points:" -ForegroundColor Cyan
Write-Host "   Frontend:     http://localhost:3000" -ForegroundColor White
Write-Host "   Backend API:  http://localhost:8000" -ForegroundColor White
Write-Host "   API Docs:     http://localhost:8000/api/v1/docs" -ForegroundColor White
Write-Host "   Health Check: http://localhost:8000/api/v1/health" -ForegroundColor White
Write-Host ""
Write-Host "?? Demo Login:" -ForegroundColor Cyan
Write-Host "   Email:    admin@xeno.com" -ForegroundColor White
Write-Host "   Password: admin123" -ForegroundColor White
Write-Host ""
Write-Host "??  Please wait 30-60 seconds for servers to fully start..." -ForegroundColor Yellow
Write-Host ""
Write-Host "?? To stop servers, close the PowerShell windows or press Ctrl+C" -ForegroundColor Gray

# Wait a bit and then test the servers
Start-Sleep -Seconds 15

try {
    Write-Host "?? Testing backend connection..." -ForegroundColor Yellow
    $response = Invoke-WebRequest -Uri "http://localhost:8000/api/v1/health" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "? Backend server is running!" -ForegroundColor Green
} catch {
    Write-Host "??  Backend server may still be starting..." -ForegroundColor Yellow
    Write-Host "   Please wait and check http://localhost:8000/api/v1/health" -ForegroundColor Gray
}

try {
    Write-Host "?? Testing frontend connection..." -ForegroundColor Yellow
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "? Frontend server is running!" -ForegroundColor Green
} catch {
    Write-Host "??  Frontend server may still be starting..." -ForegroundColor Yellow
    Write-Host "   Please wait and check http://localhost:3000" -ForegroundColor Gray
}

Write-Host ""
Write-Host "?? Xeno Platform setup complete! Happy coding!" -ForegroundColor Green
Write-Host ""

# Open browser
Start-Process "http://localhost:3000"

Read-Host "Press Enter to exit..."