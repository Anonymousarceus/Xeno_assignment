import express from 'express';
import { Request, Response } from 'express';
import { prisma } from '@/config/database';
import RedisService from '@/config/redis';
import { logInfo, logError } from '@/config/logger';
import { asyncHandler } from '@/middleware/errorHandler';

const router = express.Router();

/**
 * Basic health check
 * GET /api/v1/health
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const healthCheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    services: {
      database: 'checking...',
      redis: 'checking...',
      memory: {
        used: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
        total: Math.round((process.memoryUsage().heapTotal / 1024 / 1024) * 100) / 100,
        unit: 'MB'
      }
    }
  };

  // Test database connection
  try {
    await prisma.$queryRaw`SELECT 1`;
    healthCheck.services.database = 'connected';
  } catch (error) {
    healthCheck.services.database = 'disconnected';
    healthCheck.status = 'DEGRADED';
  }

  // Test Redis connection
  try {
    const redisHealth = await RedisService.healthCheck();
    healthCheck.services.redis = `${redisHealth.status} (${redisHealth.type})`;
    if (redisHealth.latency) {
      (healthCheck.services as any).redisLatency = `${redisHealth.latency}ms`;
    }
  } catch (error) {
    healthCheck.services.redis = 'disconnected';
    // Don't mark as degraded for Redis as we have memory fallback
    logError('Redis health check failed', error as Error);
  }

  logInfo('Health check performed', {
    status: healthCheck.status,
    services: healthCheck.services
  });

  res.json(healthCheck);
}));

/**
 * Detailed health check
 * GET /api/v1/health/detailed
 */
router.get('/detailed', asyncHandler(async (req: Request, res: Response) => {
  const detailedHealth = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    services: {
      database: { status: 'checking...', details: {} },
      redis: { status: 'checking...', details: {} },
      system: {
        memory: process.memoryUsage(),
        platform: process.platform,
        version: process.version,
        pid: process.pid
      }
    },
    endpoints: {
      auth: '/api/v1/auth',
      shopify: '/api/v1/shopify',
      dashboard: '/api/v1/dashboard',
      webhooks: '/api/v1/webhooks'
    }
  };

  // Test database with more details
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;
    
    const tenantCount = await prisma.tenant.count();
    const userCount = await prisma.user.count();
    
    detailedHealth.services.database = {
      status: 'connected',
      details: {
        latency: `${latency}ms`,
        tenants: tenantCount,
        users: userCount,
        type: 'SQLite'
      }
    };
  } catch (error) {
    detailedHealth.services.database = {
      status: 'disconnected',
      details: { error: (error as Error).message }
    };
    detailedHealth.status = 'DEGRADED';
  }

  // Test Redis with details
  try {
    const redisHealth = await RedisService.healthCheck();
    detailedHealth.services.redis = {
      status: redisHealth.status,
      details: {
        latency: redisHealth.latency ? `${redisHealth.latency}ms` : 'N/A',
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || '6379',
        type: redisHealth.type,
        fallback: redisHealth.type === 'memory' ? 'Using memory cache fallback' : 'Direct connection'
      }
    };
  } catch (error) {
    detailedHealth.services.redis = {
      status: 'fallback',
      details: { 
        error: (error as Error).message,
        type: 'memory',
        fallback: 'Using memory cache due to connection error'
      }
    };
  }

  res.json(detailedHealth);
}));

/**
 * Readiness probe
 * GET /api/v1/health/ready
 */
router.get('/ready', asyncHandler(async (req: Request, res: Response) => {
  try {
    // Check if all critical services are available
    await prisma.$queryRaw`SELECT 1`;
    
    // For Redis, we're OK with memory fallback
    const redisHealth = await RedisService.healthCheck();
    
    res.json({
      status: 'READY',
      timestamp: new Date().toISOString(),
      message: 'All services are ready',
      details: {
        database: 'connected',
        redis: `${redisHealth.status} (${redisHealth.type})`
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'NOT_READY',
      timestamp: new Date().toISOString(),
      message: 'Services not ready',
      error: (error as Error).message
    });
  }
}));

/**
 * Liveness probe
 * GET /api/v1/health/live
 */
router.get('/live', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    status: 'ALIVE',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    pid: process.pid
  });
}));

/**
 * Test Redis connection specifically
 * GET /api/v1/health/redis
 */
router.get('/redis', asyncHandler(async (req: Request, res: Response) => {
  try {
    const redis = RedisService.getInstance();
    const start = Date.now();
    
    // Test basic operations
    await redis.set('health:test', 'ok');
    const result = await redis.get('health:test');
    await redis.del('health:test');
    
    const latency = Date.now() - start;
    const healthCheck = await RedisService.healthCheck();
    
    res.json({
      status: 'connected',
      latency: `${latency}ms`,
      testResult: result,
      type: healthCheck.type,
      host: process.env.REDIS_HOST,
      port: process.env.REDIS_PORT,
      timestamp: new Date().toISOString(),
      message: healthCheck.type === 'memory' 
        ? 'Using memory cache fallback - Redis Cloud connection failed'
        : 'Connected to Redis Cloud successfully'
    });
  } catch (error) {
    // Even if Redis test fails, try to provide useful info
    const healthCheck = await RedisService.healthCheck();
    
    if (healthCheck.type === 'memory') {
      res.json({
        status: 'fallback',
        error: 'Redis Cloud connection failed, using memory cache',
        type: 'memory',
        timestamp: new Date().toISOString(),
        message: 'Application is functional with memory cache fallback'
      });
    } else {
      res.status(503).json({
        status: 'disconnected',
        error: (error as Error).message,
        timestamp: new Date().toISOString()
      });
    }
  }
}));

/**
 * Force Redis reconnection attempt
 * POST /api/v1/health/redis/reconnect
 */
router.post('/redis/reconnect', asyncHandler(async (req: Request, res: Response) => {
  try {
    await RedisService.disconnect();
    await RedisService.connect();
    
    const healthCheck = await RedisService.healthCheck();
    
    res.json({
      status: 'reconnected',
      type: healthCheck.type,
      timestamp: new Date().toISOString(),
      message: healthCheck.type === 'memory' 
        ? 'Reconnection failed, using memory cache'
        : 'Successfully reconnected to Redis Cloud'
    });
  } catch (error) {
    res.status(500).json({
      status: 'failed',
      error: (error as Error).message,
      timestamp: new Date().toISOString()
    });
  }
}));

export default router;