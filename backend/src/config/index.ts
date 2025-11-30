import dotenv from 'dotenv';

// Load environment variables first
dotenv.config();

interface Config {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  redisUrl: string;
  redisUsername: string;
  redisPassword: string;
  redisHost: string;
  redisPort: number;
  frontendUrl: string;
  corsOrigins: string[];
  
  jwt: {
    secret: string;
    refreshSecret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  
  shopify: {
    apiKey: string;
    apiSecret: string;
    scopes: string;
    appUrl: string;
    webhookSecret: string;
  };
  
  encryption: {
    key: string;
  };
  
  logging: {
    level: string;
  };
  
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
}

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'SHOPIFY_API_KEY',
  'SHOPIFY_API_SECRET',
  'ENCRYPTION_KEY',
];

// Validate required environment variables
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

export const config: Config = {
  port: parseInt(process.env.PORT || '8000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL!,
  redisUrl: process.env.REDIS_URL || '',
  redisUsername: process.env.REDIS_USERNAME || 'default',
  redisPassword: process.env.REDIS_PASSWORD || '',
  redisHost: process.env.REDIS_HOST || '',
  redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  
  jwt: {
    secret: process.env.JWT_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  
  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY!,
    apiSecret: process.env.SHOPIFY_API_SECRET!,
    scopes: process.env.SHOPIFY_SCOPES || 'read_customers,read_orders,read_products,read_inventory',
    appUrl: process.env.SHOPIFY_APP_URL || 'http://localhost:8000',
    webhookSecret: process.env.SHOPIFY_WEBHOOK_SECRET || 'default-webhook-secret',
  },
  
  encryption: {
    key: process.env.ENCRYPTION_KEY!,
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
};

export const isProduction = config.nodeEnv === 'production';
export const isDevelopment = config.nodeEnv === 'development';
export const isTest = config.nodeEnv === 'test';