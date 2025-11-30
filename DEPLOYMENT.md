# ?? Complete Deployment Guide

This guide will help you deploy the Xeno Platform to GitHub and then to production hosting services.

## ?? Pre-Deployment Checklist

- [x] ? Frontend configured for Netlify
- [x] ? Backend configured for Railway/Render
- [x] ? Environment variables documented
- [x] ? Database migrations ready
- [x] ? Git repository initialized
- [x] ? README.md completed
- [x] ? License added
- [x] ? .gitignore configured

## ?? Deploy to GitHub

### Option 1: Use the Deployment Script (Recommended)

#### Windows:
```bash
deploy.bat
```

#### Linux/Mac:
```bash
chmod +x deploy.sh
./deploy.sh
```

### Option 2: Manual Deployment

```bash
# Initialize Git (if not already done)
git init
git branch -M main

# Add all files
git add .

# Commit changes
git commit -m "?? Deploy complete Xeno Platform"

# Add remote repository
git remote add origin https://github.com/Anonymousarceus/Xeno_assignment.git

# Push to GitHub
git push -u origin main
```

## ?? Frontend Deployment (Netlify)

### Step 1: Connect Repository
1. Go to [https://netlify.com](https://netlify.com)
2. Click "New site from Git"
3. Connect your GitHub account
4. Select `Anonymousarceus/Xeno_assignment`

### Step 2: Configure Build Settings
```
Site name: xeno-platform (or your preferred name)
Branch: main
Base directory: frontend
Build command: npm run build
Publish directory: .next
```

### Step 3: Environment Variables
Add these in Netlify Dashboard ? Site settings ? Environment variables:

```
NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app/api/v1
NEXTAUTH_URL=https://your-site.netlify.app
NEXTAUTH_SECRET=supersecretkey123!@#changeThis
NEXT_PUBLIC_SHOPIFY_APP_URL=https://your-backend-url.railway.app
NEXT_PUBLIC_ENABLE_ANALYTICS=true
NEXT_PUBLIC_ENABLE_EXPORT=true
NODE_ENV=production
```

### Step 4: Deploy
- Click "Deploy site"
- Wait for build to complete
- Your site will be live at `https://your-site.netlify.app`

## ?? Backend Deployment (Railway)

### Step 1: Connect Repository
1. Go to [https://railway.app](https://railway.app)
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose `Anonymousarceus/Xeno_assignment`
5. Select the `backend` folder

### Step 2: Environment Variables
Add these in Railway Dashboard ? Variables:

```
NODE_ENV=production
PORT=8000
DATABASE_URL=postgresql://username:password@hostname:port/database
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
REDIS_URL=redis://username:password@hostname:port
SHOPIFY_API_KEY=your-shopify-api-key
SHOPIFY_API_SECRET=your-shopify-api-secret
SHOPIFY_SCOPES=read_customers,read_orders,read_products,write_webhooks
SHOPIFY_APP_URL=https://your-backend.railway.app
FRONTEND_URL=https://your-site.netlify.app
WEBHOOK_SECRET=your-webhook-secret
CORS_ORIGIN=https://your-site.netlify.app
```

### Step 3: Database Setup
Railway will automatically provision a PostgreSQL database. Update the `DATABASE_URL` with the provided connection string.

### Step 4: Deploy
- Railway will automatically deploy
- Your API will be live at `https://your-backend.railway.app`

## ?? Alternative Backend Hosting (Render)

If you prefer Render over Railway:

### Step 1: Connect Repository
1. Go to [https://render.com](https://render.com)
2. Click "New +" ? "Web Service"
3. Connect your GitHub repository
4. Choose `Anonymousarceus/Xeno_assignment`

### Step 2: Configure Service
```
Name: xeno-backend
Environment: Node
Region: Choose your preferred region
Branch: main
Root Directory: backend
Build Command: npm install && npm run build
Start Command: npm start
```

### Step 3: Environment Variables
Add the same environment variables as Railway (see above).

## ?? Production Security

### Update Environment Variables
After deployment, update your frontend environment variables with the actual URLs:

```bash
# In Netlify dashboard, update:
NEXT_PUBLIC_API_URL=https://your-actual-backend.railway.app/api/v1
NEXTAUTH_URL=https://your-actual-site.netlify.app
```

### Database Security
1. Enable SSL for database connections
2. Restrict database access to your backend service IP
3. Use strong passwords for database credentials

### API Security
1. Update CORS origins to match your frontend domain
2. Enable rate limiting in production
3. Use strong JWT secrets

## ?? Post-Deployment Testing

### 1. Test Frontend
- Visit your Netlify site
- Test login with demo credentials: `admin@xeno.com` / `admin123`
- Navigate through dashboard pages
- Check console for any errors

### 2. Test Backend API
- Visit `https://your-backend.railway.app/api/v1/health`
- Check API documentation at `/api/v1/docs`
- Test authentication endpoints

### 3. Test Integration
- Ensure frontend can communicate with backend
- Test Shopify connection (if configured)
- Verify data synchronization

## ?? Troubleshooting

### Frontend Issues
```bash
# Build fails on Netlify
- Check build logs in Netlify dashboard
- Ensure all environment variables are set
- Verify Next.js version compatibility

# Runtime errors
- Check browser console for errors
- Verify API URL is correct
- Check CORS configuration
```

### Backend Issues
```bash
# Deployment fails
- Check Railway/Render build logs
- Ensure all dependencies are in package.json
- Verify Node.js version compatibility

# Database connection errors
- Check DATABASE_URL format
- Ensure database is accessible
- Verify SSL settings
```

### Integration Issues
```bash
# CORS errors
- Update CORS_ORIGIN in backend environment
- Check frontend API URL configuration

# Authentication issues
- Verify JWT secrets match
- Check NEXTAUTH_URL configuration
- Ensure cookies are working
```

## ?? Monitoring and Maintenance

### Set up Monitoring
1. **Netlify**: Enable form notifications for build failures
2. **Railway/Render**: Set up uptime monitoring
3. **Database**: Monitor connection pool usage
4. **Redis**: Track cache hit rates

### Regular Maintenance
1. **Dependencies**: Update packages monthly
2. **Security**: Monitor for security advisories
3. **Performance**: Review application metrics
4. **Backup**: Regular database backups

## ?? Success!

Once deployed, your Xeno Platform will be live with:

- ? **Frontend**: Professional Shopify analytics dashboard
- ? **Backend**: Scalable API with multi-tenant support
- ? **Database**: Secure data storage with migrations
- ? **Authentication**: JWT-based user management
- ? **Integration**: Shopify OAuth and webhook support

### Live URLs
- **Frontend**: `https://your-site.netlify.app`
- **Backend**: `https://your-backend.railway.app`
- **API Docs**: `https://your-backend.railway.app/api/v1/docs`

## ?? Support

If you encounter any issues:

1. **Check the logs** in your hosting dashboards
2. **Review the troubleshooting** section above
3. **Create an issue** in the GitHub repository
4. **Contact support** for hosting-specific issues

---

**?? Congratulations on deploying your enterprise-grade Shopify analytics platform!**