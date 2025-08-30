#!/bin/bash

# Kill any existing electron processes
pkill -f electron || true

# Build the app
echo "Building application..."
npx vite build

# Run electron
echo "Starting Piano Coach..."
npx electron . &

# Store the PID
ELECTRON_PID=$!

echo "Piano Coach is running (PID: $ELECTRON_PID)"
echo "Press Ctrl+C to stop"

# Wait for Ctrl+C
trap "kill $ELECTRON_PID; exit" INT
wait $ELECTRON_PID