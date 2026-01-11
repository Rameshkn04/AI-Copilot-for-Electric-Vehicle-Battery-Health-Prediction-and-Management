# EV Battery Copilot - Full Stack Startup Script
# This script starts both the backend API and frontend React application

Write-Host "🔋 Starting EV Battery Copilot Full Stack System..." -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Check if virtual environment exists
if (-not (Test-Path ".venv")) {
    Write-Host "❌ Virtual environment not found. Creating one..." -ForegroundColor Yellow
    python -m venv .venv
}

# Activate virtual environment
Write-Host "🔧 Activating virtual environment..." -ForegroundColor Blue
& .\.venv\Scripts\Activate.ps1

# Install backend dependencies
Write-Host "📦 Installing backend dependencies..." -ForegroundColor Blue
pip install -r backend/requirements.txt

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js 16+ and try again." -ForegroundColor Red
    exit 1
}

# Install frontend dependencies
Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Blue
Set-Location frontend
npm install
Set-Location ..

# Start backend API server in background
Write-Host "🚀 Starting FastAPI backend server..." -ForegroundColor Green
Start-Process -FilePath ".\.venv\Scripts\python.exe" -ArgumentList "-m", "uvicorn", "api.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload" -WindowStyle Minimized

# Wait a moment for backend to start
Write-Host "⏳ Waiting for backend to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Start frontend React app in background
Write-Host "🚀 Starting React frontend..." -ForegroundColor Green
Set-Location frontend
Start-Process -FilePath "npm" -ArgumentList "start" -WindowStyle Minimized
Set-Location ..

Write-Host ""
Write-Host "🎉 EV Battery Copilot Full Stack System Started!" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green
Write-Host "🌐 Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "🔌 Backend API: http://localhost:8000" -ForegroundColor Cyan
Write-Host "📚 API Documentation: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Tips:" -ForegroundColor Yellow
Write-Host "   - Use Ctrl+C in the terminal to stop the servers" -ForegroundColor White
Write-Host "   - Check the browser for the React app" -ForegroundColor White
Write-Host "   - Visit /docs for interactive API testing" -ForegroundColor White
Write-Host ""
Write-Host "🔋 Happy battery monitoring!" -ForegroundColor Green

# Keep the script running
Write-Host "Press any key to stop the servers..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Stop the background processes
Write-Host "🛑 Stopping servers..." -ForegroundColor Red
Get-Process | Where-Object {$_.ProcessName -eq "python" -or $_.ProcessName -eq "node"} | Stop-Process -Force

Write-Host "✅ Servers stopped. Goodbye!" -ForegroundColor Green




