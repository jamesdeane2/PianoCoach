@echo off

echo =====================================
echo Piano Coach - Complete Setup and Run
echo =====================================

:: Kill any existing electron processes
taskkill /F /IM electron.exe 2>nul

:: Install dependencies if needed
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    
    :: Rebuild native modules for Electron
    echo Rebuilding native modules for Electron...
    call npm run rebuild
)

:: Build the application
echo Building application...
call npm run build:web

if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    pause
    exit /b 1
)

:: Start the application
echo Starting Piano Coach...
call npm run electron

pause
