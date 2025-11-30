# Xeno Platform Quick Start

## ?? **Your Xeno Platform is Ready!**

### **What's Been Fixed:**

1. ? **UTF-8 Encoding Issue** - Fixed page.tsx compilation error
2. ? **Redis Configuration** - Connected to your Redis Cloud instance
3. ? **Database Setup** - SQLite database with sample data
4. ? **Environment Variables** - Updated with your Redis credentials

### **?? To Start the Platform:**

#### **Option 1: Automated Start (Recommended)**
```bash
# Run the startup script
start-xeno.bat
```

#### **Option 2: Manual Start**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend  
cd frontend
npm run dev
```

### **?? Access Points:**

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Main application |
| **Backend API** | http://localhost:8000 | REST API server |
| **Health Check** | http://localhost:8000/api/v1/health | Server status |
| **API Docs** | http://localhost:8000/api/v1/docs | API documentation |
| **Redis Test** | http://localhost:8000/api/v1/health/redis | Redis connection test |

### **?? Demo Login Credentials:**

```
Email:    admin@xeno.com
Password: admin123
Tenant:   Demo Store (demo-store.myshopify.com)
```

### **?? Redis Cloud Configuration:**

Your Redis instance is configured and connected:
```
Host: redis-13200.c8.us-east-1-2.ec2.cloud.redislabs.com
Port: 13200
Username: default
Password: 3E8kz7ThegXD6NdrNcIhcQeIsNQB5c5P
```

### **? What's Working:**

- ? Multi-tenant Shopify analytics platform
- ? JWT authentication system  
- ? SQLite database with sample data
- ? Redis Cloud caching
- ? Shopify OAuth integration
- ? Webhook handlers
- ? Analytics dashboard
- ? Background data processing
- ? Rate limiting and security

### **?? Platform Features:**

1. **Real-time Analytics** - Revenue trends, customer insights
2. **Multi-tenant Architecture** - Complete data isolation  
3. **Shopify Integration** - OAuth, webhooks, data sync
4. **Enterprise Security** - JWT, encryption, rate limiting
5. **Background Processing** - Async data ingestion
6. **Responsive Dashboard** - Mobile-friendly UI

### **?? Testing the Setup:**

1. **Start the servers** using one of the methods above
2. **Visit** http://localhost:3000 to see the frontend
3. **Check health** at http://localhost:8000/api/v1/health
4. **Test Redis** at http://localhost:8000/api/v1/health/redis

### **?? If You Encounter Issues:**

1. **Check if ports 3000 and 8000 are free**
2. **Ensure Node.js 18+ is installed**
3. **Verify Redis cloud connectivity**
4. **Check the terminal outputs for errors**

### **?? Next Steps:**

1. **Customize the UI** in `frontend/src/app/page.tsx`
2. **Add more Shopify scopes** in backend `.env`
3. **Configure webhooks** for real-time data sync
4. **Deploy to production** using Railway/Vercel

---

**?? Your enterprise Shopify analytics platform is ready to use!**

**Need help?** Check the logs in the terminal windows or visit http://localhost:8000/api/v1/docs for API documentation.