import * as crypto from 'node:crypto';
import { config } from '@/config';
import { logError, logInfo } from '@/config/logger';

/**
 * Verify Shopify webhook signature using HMAC-SHA256
 */
export const verifyWebhookSignature = (rawBody: string, signature: string): boolean => {
  try {
    // Remove 'sha256=' prefix from signature if present
    const cleanSignature = signature.replace('sha256=', '');
    
    // Calculate HMAC
    const hmac = crypto
      .createHmac('sha256', config.shopify.webhookSecret)
      .update(rawBody, 'utf8')
      .digest('base64');

    // Compare signatures
    const isValid = crypto.timingSafeEqual(
      Buffer.from(hmac, 'base64'),
      Buffer.from(cleanSignature, 'base64')
    );

    if (!isValid) {
      logError('Webhook signature verification failed', {
        expectedSignature: hmac,
        receivedSignature: cleanSignature,
      });
    }

    return isValid;
  } catch (error) {
    logError('Error verifying webhook signature', error as Error);
    return false;
  }
};

/**
 * Extract shop domain from webhook headers
 */
export const extractShopDomain = (headers: Record<string, string>): string | null => {
  const shopDomain = headers['x-shopify-shop-domain'] || headers['X-Shopify-Shop-Domain'];
  
  if (!shopDomain) {
    logError('Missing shop domain in webhook headers', { headers });
    return null;
  }

  return shopDomain;
};

/**
 * Extract webhook topic from headers
 */
export const extractWebhookTopic = (headers: Record<string, string>): string | null => {
  const topic = headers['x-shopify-topic'] || headers['X-Shopify-Topic'];
  
  if (!topic) {
    logError('Missing webhook topic in headers', { headers });
    return null;
  }

  return topic;
};

/**
 * Validate webhook payload structure
 */
export const validateWebhookPayload = (payload: any, topic: string): boolean => {
  if (!payload || typeof payload !== 'object') {
    logError('Invalid webhook payload - not an object', { topic, payload });
    return false;
  }

  // Basic validation based on webhook topic
  switch (topic) {
    case 'orders/create':
    case 'orders/updated':
    case 'orders/cancelled':
      return validateOrderPayload(payload);
    
    case 'customers/create':
    case 'customers/update':
      return validateCustomerPayload(payload);
    
    case 'products/create':
    case 'products/update':
      return validateProductPayload(payload);
    
    case 'app/uninstalled':
      return true; // App uninstall doesn't have a specific payload structure
    
    default:
      logError('Unknown webhook topic', { topic });
      return false;
  }
};

/**
 * Validate order webhook payload
 */
const validateOrderPayload = (payload: any): boolean => {
  const requiredFields = ['id', 'email', 'created_at', 'updated_at', 'total_price'];
  
  for (const field of requiredFields) {
    if (!(field in payload)) {
      logError('Missing required field in order payload', { field, payload });
      return false;
    }
  }

  // Validate ID is a number
  if (typeof payload.id !== 'number') {
    logError('Order ID must be a number', { id: payload.id });
    return false;
  }

  // Validate line items if present
  if (payload.line_items && !Array.isArray(payload.line_items)) {
    logError('Order line_items must be an array', { line_items: payload.line_items });
    return false;
  }

  return true;
};

/**
 * Validate customer webhook payload
 */
const validateCustomerPayload = (payload: any): boolean => {
  const requiredFields = ['id', 'created_at', 'updated_at'];
  
  for (const field of requiredFields) {
    if (!(field in payload)) {
      logError('Missing required field in customer payload', { field, payload });
      return false;
    }
  }

  // Validate ID is a number
  if (typeof payload.id !== 'number') {
    logError('Customer ID must be a number', { id: payload.id });
    return false;
  }

  // Validate email format if present
  if (payload.email && typeof payload.email !== 'string') {
    logError('Customer email must be a string', { email: payload.email });
    return false;
  }

  return true;
};

/**
 * Validate product webhook payload
 */
const validateProductPayload = (payload: any): boolean => {
  const requiredFields = ['id', 'title', 'created_at', 'updated_at'];
  
  for (const field of requiredFields) {
    if (!(field in payload)) {
      logError('Missing required field in product payload', { field, payload });
      return false;
    }
  }

  // Validate ID is a number
  if (typeof payload.id !== 'number') {
    logError('Product ID must be a number', { id: payload.id });
    return false;
  }

  // Validate variants if present
  if (payload.variants && !Array.isArray(payload.variants)) {
    logError('Product variants must be an array', { variants: payload.variants });
    return false;
  }

  return true;
};

/**
 * Log webhook receipt for debugging
 */
export const logWebhookReceipt = (topic: string, shopDomain: string, payload: any): void => {
  logInfo('Webhook received', {
    topic,
    shopDomain,
    payloadId: payload?.id,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Create webhook response
 */
export const createWebhookResponse = (success: boolean, message?: string) => {
  return {
    success,
    message: message || (success ? 'Webhook processed successfully' : 'Webhook processing failed'),
    timestamp: new Date().toISOString(),
  };
};

/**
 * Extract tenant ID from shop domain
 * This is a utility function to find tenant by shop domain
 */
export const extractTenantIdFromShop = async (shopDomain: string): Promise<string | null> => {
  try {
    // This would typically involve a database lookup
    // For now, we'll import prisma here to avoid circular dependencies
    const { prisma } = await import('@/config/database');
    
    const tenant = await prisma.tenant.findUnique({
      where: { shopifyDomain: shopDomain },
      select: { id: true, isActive: true },

    });

    if (!tenant || !tenant.isActive) {
      logError('Tenant not found or inactive for shop domain', { shopDomain });
      return null;
    }

    return tenant.id;
  } catch (error) {
    logError('Error extracting tenant ID from shop domain', error as Error);
    return null;
  }
};