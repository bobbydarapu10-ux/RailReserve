@echo off
setlocal EnableExtensions
cd /d "%~dp0"

title RailReserve Database Seeder

echo ==================================================
echo   RailReserve - MongoDB Seed Script
echo ==================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    if exist "%ProgramFiles%\nodejs\node.exe" (
        set "PATH=%ProgramFiles%\nodejs;%APPDATA%\npm;%PATH%"
    ) else if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
        set "PATH=%LOCALAPPDATA%\Programs\nodejs;%APPDATA%\npm;%PATH%"
    )
)

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed on this PC yet.
    echo.
    echo Quick install in PowerShell:
    echo   winget install OpenJS.NodeJS.LTS
    echo.
    echo Or download from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

if not exist "backend\.env" (
    if exist "backend\.env.example" (
        echo [Setup] Creating backend\.env from backend\.env.example...
        copy /Y "backend\.env.example" "backend\.env" >nul
    )
)

if not exist "backend\node_modules" (
    echo [Setup] Installing backend dependencies...
    pushd "backend"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Failed to install backend dependencies.
        pause
        exit /b 1
    )
    popd
    echo.
)

echo [Seed] Populating MongoDB with Admin, Customer, 8 Trains, and Sample Bookings...
pushd "backend"
call npm run seed
set SEED_EXIT=%ERRORLEVEL%
popd

echo.
if not "%SEED_EXIT%"=="0" (
    echo [ERROR] Seeding failed. Ensure MongoDB is running and check backend\.env MONGO_URI.
) else (
    echo [OK] Seeding completed! You can now double-click Start-RailReserve.bat.
)
echo.
pause
