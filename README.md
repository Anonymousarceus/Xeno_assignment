# Xeno Platform - Shopify Analytics Dashboard

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Anonymousarceus/Xeno_assignment)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Enterprise-grade Shopify data ingestion and insights platform**  
> Built for multi-tenant environments with real-time analytics

## ?? Live Demo

- **Frontend**: [https://xeno-platform.netlify.app](https://xeno-platform.netlify.app)
- **API Documentation**: Available after backend deployment
- **Demo Credentials**: `admin@xeno.com` / `admin123`

## ?? Quick Deploy

### Frontend (Netlify)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Anonymousarceus/Xeno_assignment)

### Backend (Railway/Render)
- **Railway**: [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/template/nodejs)
- **Render**: [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

## ?? Features

? **Multi-tenant Shopify Integration**  
? **Real-time Analytics Dashboard**  
? **OAuth Authentication**  
? **Webhook Support**  
? **Enterprise Security**  
? **Background Data Sync**  
? **Redis Caching**  
? **Rate Limiting**  

## ??? Architecture

```
???????????????    ???????????????    ???????????????
?   Frontend   ??????   Backend   ??????  Database   ?
?  (Next.js)   ?    ? (Express)   ?    ?  (SQLite)   ?
???????????????    ???????????????    ???????????????
                           ?
                   ?????????????????
                   ?               ?
            ??????????????? ?????????????
            ?    Redis    ? ?  Shopify  ?
            ?  (Cache)    ? ?    API    ?
            ??????????????? ?????????????
```

## ??? Tech Stack

**Frontend:**
- Next.js 14
- TypeScript
- Tailwind CSS
- Radix UI

**Backend:**
- Express.js
- TypeScript
- Prisma ORM
- SQLite/PostgreSQL
- Redis
- JWT Authentication

## ? Quick Start

### 1. Clone Repository
```bash
git clone https://github.com/Anonymousarceus/Xeno_assignment.git
cd Xeno_assignment
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
```bash
# Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
```

### 4. Database Setup
```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
```

### 5. Start Development Servers
```bash
npm run dev:backend &
npm run dev:frontend
```

### 6. Access Application
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:8000
- **API Docs**: http://localhost:8000/api/v1/docs

## ?? Deployment

### Frontend Deployment (Netlify)

1. **Connect GitHub Repository**
   - Go to [Netlify](https://netlify.com)
   - Connect your GitHub repository
   - Select the `frontend` folder as base directory

2. **Build Settings**
   ```
   Base directory: frontend
   Build command: npm run build
   Publish directory: .next
   ```

3. **Environment Variables**
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api/v1
   NEXTAUTH_URL=https://your-site.netlify.app
   NEXTAUTH_SECRET=your-production-secret
   NEXT_PUBLIC_SHOPIFY_APP_URL=https://your-backend.railway.app
   ```

### Backend Deployment (Railway)

1. **Connect GitHub Repository**
   - Go to [Railway](https://railway.app)
   - Connect your repository
   - Select the `backend` folder

2. **Environment Variables**
   ```
   NODE_ENV=production
   DATABASE_URL=your-postgres-url
   REDIS_URL=your-redis-url
   JWT_SECRET=your-jwt-secret
   SHOPIFY_API_KEY=your-shopify-key
   SHOPIFY_API_SECRET=your-shopify-secret
   ```

## ?? API Documentation

### Authentication
```bash
# Login
POST /api/v1/auth/login
{
  "email": "admin@xeno.com",
  "password": "admin123"
}

# Register
POST /api/v1/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Dashboard
```bash
# Get overview metrics
GET /api/v1/dashboard/overview

# Get revenue trends
GET /api/v1/dashboard/revenue-trend?days=30

# Get top customers
GET /api/v1/dashboard/top-customers?limit=5
```

### Shopify Integration
```bash
# Connect store
POST /api/v1/shopify/connect
{
  "shop": "demo-store.myshopify.com"
}

# Sync data
POST /api/v1/shopify/sync
{
  "syncType": "full"
}
```

## ?? Configuration

### Backend Configuration
```typescript
// backend/src/config/index.ts
export const config = {
  port: process.env.PORT || 8000,
  jwtSecret: process.env.JWT_SECRET,
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL,
  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecret: process.env.SHOPIFY_API_SECRET,
    scopes: 'read_customers,read_orders,read_products'
  }
};
```

### Frontend Configuration
```typescript
// frontend/next.config.js
const nextConfig = {
  experimental: {
    missingSuspenseWithCSRBailout: false,
  },
  images: {
    unoptimized: true,
  }
};
```

## ?? Testing

```bash
# Run all tests
npm test

# Backend tests
npm run test:backend

# Frontend tests
npm run test:frontend

# Linting
npm run lint
```

## ?? Database Schema

### Core Tables
- **tenants** - Store information
- **users** - User accounts  
- **customers** - Customer data
- **orders** - Order records
- **products** - Product catalog

### Multi-Tenant Design
- Every table includes `tenantId` for data isolation
- Automatic tenant filtering in queries
- Optimized indexes for performance

## ?? Security Features

- **JWT Authentication** with refresh tokens
- **Rate Limiting** on API endpoints
- **Input Validation** with Zod schemas
- **SQL Injection Protection** via Prisma ORM
- **CORS Configuration** for cross-origin requests
- **Helmet** for security headers

## ?? Performance Optimization

- **Redis Caching** for frequently accessed data
- **Database Indexing** for fast queries
- **Connection Pooling** for database efficiency
- **Gzip Compression** for API responses
- **CDN** for static assets

## ?? Troubleshooting

### Common Issues

1. **Build Errors**
   ```bash
   # Clear cache and rebuild
   rm -rf .next node_modules
   npm install
   npm run build
   ```

2. **Database Connection**
   ```bash
   # Reset database
   npx prisma migrate reset
   npx prisma db seed
   ```

3. **Environment Variables**
   ```bash
   # Check environment loading
   npm run dev:backend -- --debug
   ```

## ?? Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## ?? License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ?? Support

- **Documentation**: [GitHub Wiki](https://github.com/Anonymousarceus/Xeno_assignment/wiki)
- **Issues**: [GitHub Issues](https://github.com/Anonymousarceus/Xeno_assignment/issues)
- **Email**: support@xeno-platform.com

---

**?? Built with ?? for the Shopify ecosystem**

> This project demonstrates enterprise-grade architecture patterns, multi-tenant design, and production-ready deployment strategies.