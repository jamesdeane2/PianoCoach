@echo off

echo Piano Coach Setup and Run
echo =========================

:: Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo Failed to install dependencies!
        pause
        exit /b 1
    )
)

:: Kill any existing electron processes
taskkill /F /IM electron.exe 2>nul

:: Build the app using npm scripts
echo Building application...
call npm run build:web

if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    pause
    exit /b 1
)

:: Run electron
echo Starting Piano Coach...
call npm run electron

pause
