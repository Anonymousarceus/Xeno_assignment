import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { config } from '@/config';
import DatabaseService from '@/config/database';
import RedisService from '@/config/redis';
import { logInfo, logError } from '@/config/logger';

// Middleware
import { errorHandler, notFoundHandler } from '@/middleware/errorHandler';
import { generalLimiter } from '@/middleware/rateLimiter';

// Routes
import authRoutes from '@/routes/auth';
import healthRoutes from '@/routes/health';
import shopifyRoutes from '@/routes/shopify';
import dashboardRoutes from '@/routes/dashboard';
import webhookRoutes from '@/routes/webhooks';

const app = express();

// Trust proxy (important for rate limiting and IP detection)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
app.use(cors({
  origin: (origin: any, callback: any) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (config.corsOrigins.includes(origin) || config.nodeEnv === 'development') {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Shopify-Topic',
    'X-Shopify-Shop-Domain',
    'X-Shopify-Hmac-Sha256',
  ],
}));

// Compression middleware
app.use(compression());

// Request parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate limiting
app.use('/api', generalLimiter);

// Health check routes (before rate limiting for monitoring)
app.use('/api/v1/health', healthRoutes);

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/shopify', shopifyRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/webhooks', webhookRoutes);

// API documentation (we'll implement this later)
if (config.nodeEnv === 'development') {
  app.get('/api/v1/docs', (req: any, res: any) => {
    res.json({
      message: 'Xeno Shopify Platform API Documentation',
      version: '1.0.0',
      environment: config.nodeEnv,
      endpoints: {
        authentication: [
          'POST /api/v1/auth/login',
          'POST /api/v1/auth/register',
          'POST /api/v1/auth/refresh',
          'GET  /api/v1/auth/profile',
          'PUT  /api/v1/auth/profile',
          'POST /api/v1/auth/change-password',
        ],
        shopify: [
          'POST /api/v1/shopify/install',
          'GET  /api/v1/shopify/callback',
          'GET  /api/v1/shopify/test-connection',
          'GET  /api/v1/shopify/shop',
          'POST /api/v1/shopify/sync',
          'GET  /api/v1/shopify/api-limits',
          'POST /api/v1/shopify/reconnect',
        ],
        dashboard: [
          'GET  /api/v1/dashboard/overview',
          'GET  /api/v1/dashboard/revenue-trends',
          'GET  /api/v1/dashboard/top-customers',
          'GET  /api/v1/dashboard/order-status',
          'GET  /api/v1/dashboard/top-products',
          'GET  /api/v1/dashboard/customer-ltv',
          'GET  /api/v1/dashboard/retention',
          'GET  /api/v1/dashboard/sync-status',
          'GET  /api/v1/dashboard/insights',
          'GET  /api/v1/dashboard/export',
        ],
        webhooks: [
          'POST /api/v1/webhooks/customers/create',
          'POST /api/v1/webhooks/customers/update',
          'POST /api/v1/webhooks/orders/create',
          'POST /api/v1/webhooks/orders/updated',
          'POST /api/v1/webhooks/orders/cancelled',
          'POST /api/v1/webhooks/products/create',
          'POST /api/v1/webhooks/products/update',
          'POST /api/v1/webhooks/app/uninstalled',
        ],
        monitoring: [
          'GET  /api/v1/health',
          'GET  /api/v1/health/detailed',
          'GET  /api/v1/health/ready',
          'GET  /api/v1/health/live',
          'GET  /api/v1/health/redis',
          'POST /api/v1/health/redis/reconnect',
        ],
      },
    });
  });
}

// Root route
app.get('/', (req: any, res: any) => {
  res.json({
    message: 'Xeno Shopify Platform API',
    version: '1.0.0',
    environment: config.nodeEnv,
    documentation: '/api/v1/docs',
    health: '/api/v1/health',
    status: 'operational',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use('*', notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

/**
 * Start the server
 */
async function startServer(): Promise<void> {
  try {
    // Connect to database
    await DatabaseService.connect();
    logInfo('Database connected successfully');

    // Try to connect to Redis (with fallback)
    try {
      await RedisService.connect();
      logInfo('Redis connection attempted');
    } catch (error) {
      logError('Redis connection failed, using memory fallback', error as Error);
    }

    // Start the server
    const server = app.listen(config.port, () => {
      logInfo(`?? Xeno Platform API running on port ${config.port}`, {
        port: config.port,
        environment: config.nodeEnv,
        url: `http://localhost:${config.port}`,
        docs: `http://localhost:${config.port}/api/v1/docs`,
        health: `http://localhost:${config.port}/api/v1/health`,
      });
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logInfo(`Received ${signal}, starting graceful shutdown...`);

      server.close(async () => {
        logInfo('HTTP server closed');

        try {
          await DatabaseService.disconnect();
          logInfo('Database disconnected');

          await RedisService.disconnect();
          logInfo('Redis disconnected');

          logInfo('Graceful shutdown completed');
          process.exit(0);
        } catch (error) {
          logError('Error during shutdown', error as Error);
          process.exit(1);
        }
      });
    };

    // Listen for termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logError('Uncaught Exception', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logError('Unhandled Rejection at Promise', {
        promise,
        reason,
      });
      process.exit(1);
    });

  } catch (error) {
    logError('Failed to start server', error as Error);
    process.exit(1);
  }
}

// Start the server if this file is run directly
if (require.main === module) {
  startServer();
}

export default app;