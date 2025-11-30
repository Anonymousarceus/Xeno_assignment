import express from 'express';
import { Request, Response } from 'express';
import { DataIngestionService } from '@/services/dataIngestionService';
import { 
  verifyWebhookSignature,
  extractShopDomain,
  extractWebhookTopic,
  validateWebhookPayload,
  logWebhookReceipt,
  createWebhookResponse,
  extractTenantIdFromShop
} from '@/utils/webhookVerification';
import { webhookLimiter } from '@/middleware/rateLimiter';
import { asyncHandler } from '@/middleware/errorHandler';
import { logInfo, logError } from '@/config/logger';
import type {
  ShopifyCustomer,
  ShopifyOrder,
  ShopifyProduct
} from '@/types';

const router = express.Router();
const ingestionService = new DataIngestionService();

// Apply rate limiting to webhook endpoints
router.use(webhookLimiter);

// Middleware to capture raw body for signature verification
router.use('/webhooks', express.raw({ type: 'application/json' }));

/**
 * Middleware to verify webhook signatures
 */
const verifyWebhook = async (req: Request, res: Response, next: Function) => {
  try {
    const signature = req.headers['x-shopify-hmac-sha256'] as string;
    const rawBody = req.body.toString();

    if (!signature) {
      return res.status(401).json(createWebhookResponse(false, 'Missing webhook signature'));
    }

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(401).json(createWebhookResponse(false, 'Invalid webhook signature'));
    }

    // Parse body as JSON for further processing
    req.body = JSON.parse(rawBody);
    next();
  } catch (error) {
    logError('Webhook verification failed', error as Error);
    res.status(400).json(createWebhookResponse(false, 'Webhook verification failed'));
  }
};

/**
 * Customer created webhook
 * POST /api/v1/webhooks/customers/create
 */
router.post(
  '/customers/create',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const customer: ShopifyCustomer = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    if (!validateWebhookPayload(customer, 'customers/create')) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid customer payload'));
    }

    logWebhookReceipt(topic, shopDomain, customer);

    // Get tenant ID from shop domain
    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      // Process the customer using ingestion service
      await ingestionService.syncCustomers(tenantId, {});

      logInfo('Customer webhook processed successfully', {
        shopDomain,
        customerId: customer.id,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Customer created successfully'));
    } catch (error) {
      logError('Customer webhook processing failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to process customer'));
    }
  })
);

/**
 * Customer updated webhook
 * POST /api/v1/webhooks/customers/update
 */
router.post(
  '/customers/update',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const customer: ShopifyCustomer = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    logWebhookReceipt(topic, shopDomain, customer);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      // Sync specific customer or trigger incremental sync
      await ingestionService.syncCustomers(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // Last 5 minutes
      });

      logInfo('Customer update webhook processed', {
        shopDomain,
        customerId: customer.id,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Customer updated successfully'));
    } catch (error) {
      logError('Customer update webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to update customer'));
    }
  })
);

/**
 * Order created webhook
 * POST /api/v1/webhooks/orders/create
 */
router.post(
  '/orders/create',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const order: ShopifyOrder = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    if (!validateWebhookPayload(order, 'orders/create')) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid order payload'));
    }

    logWebhookReceipt(topic, shopDomain, order);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      // Process new order
      await ingestionService.syncOrders(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });

      logInfo('Order created webhook processed', {
        shopDomain,
        orderId: order.id,
        orderNumber: order.name,
        totalPrice: order.total_price,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Order created successfully'));
    } catch (error) {
      logError('Order creation webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to process order'));
    }
  })
);

/**
 * Order updated webhook
 * POST /api/v1/webhooks/orders/updated
 */
router.post(
  '/orders/updated',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const order: ShopifyOrder = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    logWebhookReceipt(topic, shopDomain, order);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      await ingestionService.syncOrders(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });

      logInfo('Order updated webhook processed', {
        shopDomain,
        orderId: order.id,
        orderNumber: order.name,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Order updated successfully'));
    } catch (error) {
      logError('Order update webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to update order'));
    }
  })
);

/**
 * Order cancelled webhook
 * POST /api/v1/webhooks/orders/cancelled
 */
router.post(
  '/orders/cancelled',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const order: ShopifyOrder = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    logWebhookReceipt(topic, shopDomain, order);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      await ingestionService.syncOrders(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });

      logInfo('Order cancelled webhook processed', {
        shopDomain,
        orderId: order.id,
        orderNumber: order.name,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Order cancellation processed'));
    } catch (error) {
      logError('Order cancellation webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to process cancellation'));
    }
  })
);

/**
 * Product created webhook
 * POST /api/v1/webhooks/products/create
 */
router.post(
  '/products/create',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const product: ShopifyProduct = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    if (!validateWebhookPayload(product, 'products/create')) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid product payload'));
    }

    logWebhookReceipt(topic, shopDomain, product);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      await ingestionService.syncProducts(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });

      logInfo('Product created webhook processed', {
        shopDomain,
        productId: product.id,
        title: product.title,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Product created successfully'));
    } catch (error) {
      logError('Product creation webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to process product'));
    }
  })
);

/**
 * Product updated webhook
 * POST /api/v1/webhooks/products/update
 */
router.post(
  '/products/update',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);
    const product: ShopifyProduct = req.body;

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    logWebhookReceipt(topic, shopDomain, product);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      await ingestionService.syncProducts(tenantId, {
        updatedAtMin: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });

      logInfo('Product updated webhook processed', {
        shopDomain,
        productId: product.id,
        title: product.title,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'Product updated successfully'));
    } catch (error) {
      logError('Product update webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to update product'));
    }
  })
);

/**
 * App uninstalled webhook
 * POST /api/v1/webhooks/app/uninstalled
 */
router.post(
  '/app/uninstalled',
  verifyWebhook,
  asyncHandler(async (req: Request, res: Response) => {
    const shopDomain = extractShopDomain(req.headers as Record<string, string>);
    const topic = extractWebhookTopic(req.headers as Record<string, string>);

    if (!shopDomain || !topic) {
      return res.status(400).json(createWebhookResponse(false, 'Invalid webhook headers'));
    }

    logWebhookReceipt(topic, shopDomain, req.body);

    const tenantId = await extractTenantIdFromShop(shopDomain);
    if (!tenantId) {
      return res.status(404).json(createWebhookResponse(false, 'Tenant not found'));
    }

    try {
      // Handle app uninstallation using Shopify service
      const { ShopifyService } = await import('@/services/shopifyService');
      const shopifyService = new ShopifyService();
      await shopifyService.handleAppUninstall(shopDomain);

      logInfo('App uninstalled webhook processed', {
        shopDomain,
        tenantId,
      });

      res.json(createWebhookResponse(true, 'App uninstallation processed'));
    } catch (error) {
      logError('App uninstall webhook failed', error as Error);
      res.status(500).json(createWebhookResponse(false, 'Failed to process app uninstall'));
    }
  })
);

/**
 * Test webhook endpoint for development
 * POST /api/v1/webhooks/test
 */
router.post(
  '/test',
  asyncHandler(async (req: Request, res: Response) => {
    const { type, payload } = req.body;

    logInfo('Test webhook received', {
      type,
      payload,
      headers: req.headers,
    });

    res.json({
      success: true,
      message: 'Test webhook received',
      data: {
        type,
        receivedAt: new Date().toISOString(),
        headers: req.headers,
        payload,
      },
    });
  })
);

export default router;