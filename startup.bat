@echo off
echo ====================================
echo AI Stock Research System - Startup
echo ====================================
echo.

echo [1/4] Starting Docker containers (Backend, Redis, PostgreSQL)...
docker-compose up -d
if errorlevel 1 (
    echo ERROR: Failed to start Docker containers
    echo Make sure Docker Desktop is running
    pause
    exit /b 1
)
echo ✓ Docker containers started
echo.

echo [2/4] Waiting for services to be ready (10 seconds)...
timeout /t 10 /nobreak > nul
echo ✓ Services ready
echo.

echo [3/4] Installing frontend dependencies (if needed)...
cd frontend
if not exist "node_modules" (
    echo Installing Node.js dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install frontend dependencies
        cd ..
        pause
        exit /b 1
    )
) else (
    echo ✓ Dependencies already installed
)
echo.

echo [4/4] Starting Next.js frontend server...
echo.
echo ====================================
echo System Started Successfully!
echo ====================================
echo Backend API:  http://localhost:8000
echo API Docs:     http://localhost:8000/docs
echo Frontend:     http://localhost:3000 (or 3001)
echo Metrics:      http://localhost:8000/metrics
echo ====================================
echo.
echo Starting frontend (press CTRL+C to stop)...
echo.

call npm run dev
