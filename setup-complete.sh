#!/bin/bash

# Xeno Platform Setup Script
echo "?? Setting up Xeno Platform..."

# Install root dependencies
echo "?? Installing root dependencies..."
npm install

# Setup backend
echo "?? Setting up backend..."
cd backend
npm install

# Generate Prisma client
echo "?? Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "??? Running database migrations..."
npx prisma migrate dev --name init

# Build backend
echo "??? Building backend..."
npm run build

cd ..

# Setup frontend
echo "?? Setting up frontend..."
cd frontend
npm install
npm run build

cd ..

echo "? Setup completed!"
echo ""
echo "?? Next steps:"
echo "1. Start PostgreSQL and Redis servers"
echo "2. Run: cd backend && npm run dev"
echo "3. In another terminal: cd frontend && npm run dev"
echo "4. Open http://localhost:3000"