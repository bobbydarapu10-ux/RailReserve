@echo off
setlocal EnableExtensions
cd /d "%~dp0"

title RailReserve Launcher

echo ==================================================
echo   RailReserve - Full-Stack MERN Launcher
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
    echo Also ensure MongoDB is running locally or set MONGO_URI in backend\.env.
    echo.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm was not found in your PATH.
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

if not exist "frontend\.env" (
    if exist "frontend\.env.example" (
        echo [Setup] Creating frontend\.env from frontend\.env.example...
        copy /Y "frontend\.env.example" "frontend\.env" >nul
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

if not exist "frontend\node_modules" (
    echo [Setup] Installing frontend dependencies...
    pushd "frontend"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] Failed to install frontend dependencies.
        pause
        exit /b 1
    )
    popd
    echo.
)

echo [1/3] Starting RailReserve Backend ^(http://localhost:5000^)...
start "RailReserve Backend" cmd /k "cd /d ""%~dp0backend"" && npm run dev"

echo [2/3] Starting RailReserve Frontend ^(http://localhost:5173^)...
start "RailReserve Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo [3/3] Waiting for dev servers to initialize...
timeout /t 4 /nobreak >nul 2>&1
if errorlevel 1 ping -n 4 127.0.0.1 >nul

start "" "http://localhost:5173"

echo.
echo RailReserve is starting in two separate terminal windows:
echo   - Backend API:  http://localhost:5000
echo   - Frontend App: http://localhost:5173
echo.
echo Tip: Double-click Seed-Database.bat once if you haven't seeded MongoDB yet.
echo Close the Backend and Frontend terminal windows when you want to stop the app.
echo.
pause
