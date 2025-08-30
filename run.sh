#!/bin/bash

# Kill any existing electron processes
pkill -f electron || true

# Check if node_modules exists, if not install dependencies
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Build the app (skip TypeScript checking for now)
echo "Building application..."
npm run build:web

if [ $? -ne 0 ]; then
    echo "Build failed!"
    exit 1
fi

# Run electron
echo "Starting Piano Coach..."
npm run electron &

# Store the PID
ELECTRON_PID=$!

echo "Piano Coach is running (PID: $ELECTRON_PID)"
echo "Press Ctrl+C to stop"

# Wait for Ctrl+C
trap "kill $ELECTRON_PID; exit" INT
wait $ELECTRON_PID
