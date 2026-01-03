@echo off
echo ====================================
echo AI Stock Research System - Shutdown
echo ====================================
echo.

echo [1/2] Stopping Docker containers...
docker-compose down
if errorlevel 1 (
    echo WARNING: Failed to stop Docker containers cleanly
    echo You may need to stop them manually via Docker Desktop
) else (
    echo ✓ Docker containers stopped
)
echo.

echo [2/2] Cleaning up...
echo ✓ All services stopped
echo.

echo ====================================
echo System Shutdown Complete
echo ====================================
echo.
echo To restart, run: startup.bat
echo.
pause
