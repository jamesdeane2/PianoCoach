#!/bin/bash

echo "====================================="
echo "Piano Coach - Complete Setup and Run"
echo "====================================="

# Clean up any existing processes
pkill -f electron || true

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    
    # Rebuild native modules for Electron
    echo "Rebuilding native modules for Electron..."
    npm run rebuild
fi

# Build the application
echo "Building application..."
npm run build:web

if [ $? -ne 0 ]; then
    echo "Build failed!"
    exit 1
fi

# Start the application
echo "Starting Piano Coach..."
npm run electron
