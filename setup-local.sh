#!/bin/bash

echo "Local Development Setup - MongoDB Clicks Simulator"
echo "================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed. Please install it first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "Error: npm is not installed. Please install it first."
    exit 1
fi

# Install dependencies if not present
if [ ! -d "node_modules" ]; then
    echo "Installing local dependencies..."
    npm install --only=dev
    npm install mongodb dotenv
fi

echo "✅ Local environment ready!"
echo ""
echo "Available commands:"
echo "1. npm run local:start    - Start local simulation (runs every 2 minutes)"
echo "2. npm run local:once     - Run once manually"
echo "3. npm run local:test     - Test MongoDB connection"
echo ""
echo "Configuration:"
echo "- Create .env file with: MONGODB_URI=your-connection-string"
echo "- Or use local MongoDB: MONGODB_URI=mongodb://localhost:27017/clicks-db"