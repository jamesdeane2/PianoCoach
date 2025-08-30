@echo off

echo =====================================
echo Piano Coach - Windows Installation
echo =====================================
echo.

:: Clean up old installation
if exist "node_modules" (
    echo Cleaning old installation...
    rmdir /s /q node_modules 2>nul
)

if exist "package-lock.json" (
    del package-lock.json 2>nul
)

:: Install dependencies
echo Installing dependencies...
call npm install

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo First install attempt failed. Trying alternative approach...
    
    :: Install the missing rollup module directly
    call npm install @rollup/rollup-win32-x64-msvc
    
    :: Try install again
    call npm install
)

:: Build the application
echo.
echo Building application...
call npm run build:web

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Build failed!
    echo Trying to install Vite directly...
    call npm install vite@latest
    call npm run build:web
)

:: Start the application
echo.
echo Starting Piano Coach...
call npm run electron

pause
