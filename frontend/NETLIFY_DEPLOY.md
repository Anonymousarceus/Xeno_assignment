# Netlify Deployment Instructions

## Quick Deploy Steps:

1. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build the project:**
   ```bash
   npm run build
   ```

4. **Deploy to Netlify:**
   - Go to [netlify.com](https://netlify.com)
   - Drag and drop the entire `frontend` folder to Netlify
   - Or connect your GitHub repository and select the `frontend` folder as the base directory

## Important Configuration:

### Build Settings (if connecting via Git):
- **Build command:** `npm run build`
- **Publish directory:** `out`
- **Base directory:** `frontend`

### Environment Variables to Add in Netlify:
1. Go to Site settings > Environment variables
2. Add these variables:
   - `NEXT_PUBLIC_API_URL`: Your production backend URL
   - `NEXTAUTH_URL`: Your Netlify site URL
   - `NEXTAUTH_SECRET`: A secure secret for NextAuth
   - `NEXT_PUBLIC_SHOPIFY_APP_URL`: Your production backend URL
   - `NEXT_PUBLIC_ENABLE_ANALYTICS`: "true"
   - `NEXT_PUBLIC_ENABLE_EXPORT`: "true"
   - `NODE_ENV`: "production"

### Files Modified for Netlify:
- ? `next.config.js` - Configured for static export
- ? `netlify.toml` - Netlify configuration file
- ? `.env.production` - Production environment template
- ? `package.json` - Updated build scripts

### What's Ready:
- Static export configuration
- Proper routing redirects
- Security headers
- Production environment setup

## Next Steps:
1. Update the URLs in `.env.production` with your actual production URLs
2. Upload the `frontend` folder to Netlify
3. Configure environment variables in Netlify dashboard
4. Your site will be live!