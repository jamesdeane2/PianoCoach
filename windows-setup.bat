@echo off

echo =====================================
echo Piano Coach - Windows Setup
echo =====================================

:: Clean up old modules if they exist
if exist "node_modules" (
    echo Cleaning old installation...
    rmdir /s /q node_modules 2>nul
)

:: Install fresh dependencies
echo Installing dependencies (this may take a few minutes)...
call npm install --no-optional

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Installation failed!
    echo Please make sure you have Node.js installed.
    echo You can download it from: https://nodejs.org/
    pause
    exit /b 1
)

:: Build the application
echo.
echo Building application...
call npm run build:web

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Build failed!
    pause
    exit /b 1
)

:: Start the application
echo.
echo Starting Piano Coach...
call npm run electron

pause
