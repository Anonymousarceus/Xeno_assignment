#!/bin/bash

# ?? Xeno Platform - GitHub Deployment Script
# This script will help you deploy your project to GitHub and Netlify

echo "?? Starting Xeno Platform deployment..."

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "?? Initializing Git repository..."
    git init
    git branch -M main
else
    echo "? Git repository already initialized"
fi

# Add all files
echo "?? Adding files to Git..."
git add .

# Commit changes
echo "?? Committing changes..."
git commit -m "?? Deploy Xeno Platform - Complete Shopify Analytics Dashboard

Features:
? Multi-tenant Shopify integration
? Real-time analytics dashboard  
? OAuth authentication
? Webhook support
? Enterprise security
? Background data sync
? Redis caching
? Rate limiting

Tech Stack:
- Frontend: Next.js 14, TypeScript, Tailwind CSS
- Backend: Express.js, Prisma, SQLite
- Deployment: Netlify (Frontend), Railway (Backend)
"

# Check if remote exists
if git remote get-url origin >/dev/null 2>&1; then
    echo "?? Remote origin already exists"
else
    echo "?? Adding GitHub remote..."
    git remote add origin https://github.com/Anonymousarceus/Xeno_assignment.git
fi

# Push to GitHub
echo "?? Pushing to GitHub..."
git push -u origin main

echo "? Deployment to GitHub complete!"
echo ""
echo "?? Next Steps:"
echo "1. ?? Frontend Deployment (Netlify):"
echo "   - Go to https://netlify.com"
echo "   - Connect your GitHub repository"
echo "   - Set base directory: 'frontend'"
echo "   - Build command: 'npm run build'"
echo "   - Publish directory: '.next'"
echo ""
echo "2. ?? Backend Deployment (Railway):"
echo "   - Go to https://railway.app"
echo "   - Connect your GitHub repository"
echo "   - Select the 'backend' folder"
echo "   - Add environment variables"
echo ""
echo "3. ?? Environment Variables to add in Netlify:"
echo "   NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api/v1"
echo "   NEXTAUTH_URL=https://your-site.netlify.app"
echo "   NEXTAUTH_SECRET=your-production-secret"
echo "   NEXT_PUBLIC_SHOPIFY_APP_URL=https://your-backend.railway.app"
echo ""
echo "?? Repository URL: https://github.com/Anonymousarceus/Xeno_assignment"
echo ""
echo "?? Happy deploying!"