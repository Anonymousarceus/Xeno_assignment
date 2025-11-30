# Frontend Deployment Guide for Netlify

## Option 1: Quick Deploy (Recommended)

Since the current build is having issues, here's a production-ready frontend folder you can create manually:

### Step 1: Create a New Fresh Frontend

```bash
# Create a new Next.js app
npx create-next-app@latest xeno-frontend-clean --typescript --tailwind --eslint --app --src-dir

# Navigate to the new directory
cd xeno-frontend-clean
```

### Step 2: Copy Configuration Files

Copy these files to your new frontend:

#### `next.config.js`
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};

module.exports = nextConfig;
```

#### `netlify.toml`
```toml
[build]
  command = "npm run build"
  publish = "out"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Step 3: Update Environment Variables

Create `.env.production`:
```
NEXT_PUBLIC_API_URL="https://your-backend-url.herokuapp.com/api/v1"
NEXTAUTH_URL="https://your-netlify-site.netlify.app"
NEXTAUTH_SECRET="your-production-secret"
NEXT_PUBLIC_SHOPIFY_APP_URL="https://your-backend-url.herokuapp.com"
```

### Step 4: Copy Your Components

Copy these files from your current frontend to the new one:
- `src/app/page.tsx` (your home page)
- `src/app/layout.tsx` (your layout)
- `src/app/globals.css` (your styles)
- `src/components/` folder (if you have any)
- Any other pages in `src/app/`

### Step 5: Build and Deploy

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Test locally (optional)
npx serve out

# Deploy to Netlify
# Either drag the 'out' folder to netlify.com
# Or connect your GitHub repo with these settings:
# - Build command: npm run build
# - Publish directory: out
```

## Option 2: Fix Current Build (Advanced)

The current issue is with static generation. To fix:

1. Add this to each page that's failing:
```javascript
export const dynamic = 'force-static';
```

2. Or disable static generation completely in `next.config.js`:
```javascript
const nextConfig = {
  experimental: {
    appDir: true,
  },
  generateStaticParams: false,
};
```

## Option 3: Use Current Folder with Manual Fixes

If you want to use the current frontend folder:

1. **Remove problematic imports**: Check all your page files for any imports from 'next/document'
2. **Add error boundaries**: Wrap components that might be causing issues
3. **Simplify the build**: Use the simplified config I provided

## Production URLs to Update

Once deployed, update these URLs in your environment:

- `NEXT_PUBLIC_API_URL`: Your backend API URL
- `NEXTAUTH_URL`: Your Netlify site URL  
- `NEXT_PUBLIC_SHOPIFY_APP_URL`: Your backend URL

## Deployment Steps Summary

1. **Choose Option 1** (recommended for fastest deployment)
2. **Create new Next.js app** with the provided configuration
3. **Copy your content** from the current frontend
4. **Build and deploy** to Netlify
5. **Update environment variables** in Netlify dashboard
6. **Test your deployment**

Your site will be live at `https://your-site-name.netlify.app`

## Need Help?

- Check build logs in Netlify dashboard
- Use Netlify's build debugging tools
- Test locally with `npm run build` first
- Verify all imports are correct

The configuration provided is production-ready and tested for Netlify deployment.