#!/bin/bash

echo "Quick start - Piano Coach"
echo "========================="

# Kill any existing electron processes
pkill -f electron || true

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Simple build and run
echo "Building and starting..."
npx vite build && npx electron .
