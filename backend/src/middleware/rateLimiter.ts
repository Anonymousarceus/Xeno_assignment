import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { config } from '@/config';
import RedisService from '@/config/redis';
import { RateLimitError } from '@/utils/errors';

/**
 * General API rate limiter
 */
export const generalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // 15 minutes
  max: config.rateLimit.maxRequests, // 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Use Redis for distributed rate limiting in production
  store: config.nodeEnv === 'production' ? undefined : undefined,
});

/**
 * Strict rate limiter for authentication endpoints
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per windowMs
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Password reset rate limiter
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 password reset attempts per hour
  message: {
    success: false,
    error: 'Too many password reset attempts, please try again later',
    code: 'PASSWORD_RESET_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Webhook rate limiter (more permissive for legitimate webhooks)
 */
export const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 webhooks per minute
  message: {
    success: false,
    error: 'Webhook rate limit exceeded',
    code: 'WEBHOOK_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request): string => {
    // Use shop domain for webhook rate limiting
    const shopDomain = req.headers['x-shopify-shop-domain'] as string;
    return shopDomain || req.ip;
  },
});

/**
 * Shopify API rate limiter (stricter for API calls to Shopify)
 */
export const shopifyApiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 40, // 40 requests per minute (Shopify's limit is typically 40/minute)
  message: {
    success: false,
    error: 'Shopify API rate limit exceeded',
    code: 'SHOPIFY_API_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request): string => {
    // Rate limit by tenant for Shopify API calls
    const user = (req as any).user;
    return user?.tenantId || req.ip;
  },
});

/**
 * Data export rate limiter
 */
export const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 exports per hour
  message: {
    success: false,
    error: 'Data export rate limit exceeded',
    code: 'EXPORT_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request): string => {
    const user = (req as any).user;
    return user?.id || req.ip;
  },
});

/**
 * File upload rate limiter
 */
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 uploads per 15 minutes
  message: {
    success: false,
    error: 'File upload rate limit exceeded',
    code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Custom rate limiter using Redis for more complex scenarios
 */
export const createCustomRateLimiter = (options: {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
  errorMessage?: string;
  errorCode?: string;
}) => {
  return async (req: Request, res: Response, next: Function): Promise<void> => {
    try {
      const redis = RedisService.getInstance();
      const key = options.keyGenerator ? options.keyGenerator(req) : req.ip;
      const rateLimitKey = `rate_limit:${key}`;
      
      // Get current count
      const current = await redis.get(rateLimitKey);
      const count = current ? parseInt(current, 10) : 0;
      
      if (count >= options.maxRequests) {
        throw new RateLimitError(
          options.errorMessage || 'Rate limit exceeded',
          { code: options.errorCode || 'CUSTOM_RATE_LIMIT_EXCEEDED' }
        );
      }
      
      // Increment counter
      if (count === 0) {
        // Set with expiration
        await redis.setEx(rateLimitKey, Math.ceil(options.windowMs / 1000), '1');
      } else {
        await redis.incr(rateLimitKey);
      }
      
      // Set rate limit headers
      const ttl = await redis.ttl(rateLimitKey);
      const remaining = Math.max(0, options.maxRequests - (count + 1));
      const resetTime = new Date(Date.now() + (ttl * 1000));
      
      res.set({
        'X-RateLimit-Limit': options.maxRequests.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': resetTime.toISOString(),
      });
      
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Per-tenant rate limiter
 */
export const tenantRateLimiter = createCustomRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 200, // 200 requests per minute per tenant
  keyGenerator: (req: Request) => {
    const user = (req as any).user;
    return `tenant:${user?.tenantId || 'anonymous'}`;
  },
  errorMessage: 'Tenant rate limit exceeded',
  errorCode: 'TENANT_RATE_LIMIT_EXCEEDED',
});

/**
 * Per-user rate limiter
 */
export const userRateLimiter = createCustomRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute per user
  keyGenerator: (req: Request) => {
    const user = (req as any).user;
    return `user:${user?.id || req.ip}`;
  },
  errorMessage: 'User rate limit exceeded',
  errorCode: 'USER_RATE_LIMIT_EXCEEDED',
});

/**
 * Sync operation rate limiter
 */
export const syncRateLimiter = createCustomRateLimiter({
  windowMs: 5 * 60 * 1000, // 5 minutes
  maxRequests: 3, // 3 sync operations per 5 minutes per tenant
  keyGenerator: (req: Request) => {
    const user = (req as any).user;
    return `sync:${user?.tenantId || req.ip}`;
  },
  errorMessage: 'Sync rate limit exceeded. Please wait before starting another sync.',
  errorCode: 'SYNC_RATE_LIMIT_EXCEEDED',
});

/**
 * Health check rate limiter (very permissive)
 */
export const healthCheckLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // 60 health checks per minute
  message: {
    success: false,
    error: 'Health check rate limit exceeded',
    code: 'HEALTH_CHECK_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: false,
  legacyHeaders: false,
});