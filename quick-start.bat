@echo off

echo Quick start - Piano Coach
echo =========================

:: Kill any existing electron processes
taskkill /F /IM electron.exe 2>nul

:: Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
)

:: Simple build and run
echo Building and starting...
call npx vite build && call npx electron .

pause
