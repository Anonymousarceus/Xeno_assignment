import express from 'express';
import { Request, Response } from 'express';
import { ShopifyService } from '@/services/shopifyService';
import { DataIngestionService } from '@/services/dataIngestionService';
import { authenticateToken } from '@/middleware/auth';
import { 
  validateBody,
  validateQuery,
  sanitizeInput 
} from '@/middleware/validation';
import { shopifyApiLimiter, syncRateLimiter } from '@/middleware/rateLimiter';
import { 
  shopifyInstallSchema,
  shopifyCallbackSchema,
  triggerSyncSchema
} from '@/validators';
import { asyncHandler } from '@/middleware/errorHandler';
import { logInfo, logError } from '@/config/logger';
import type { AuthenticatedRequest } from '@/types';

const router = express.Router();
const shopifyService = new ShopifyService();
const ingestionService = new DataIngestionService();

// Apply middleware
router.use(sanitizeInput);
router.use(shopifyApiLimiter);

/**
 * Generate Shopify OAuth installation URL
 * POST /api/v1/shopify/install
 */
router.post(
  '/install',
  validateBody(shopifyInstallSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { shop } = req.body;

    const installUrl = await shopifyService.generateOAuthUrl(shop);

    res.json({
      success: true,
      data: {
        installUrl,
        shop,
      },
    });
  })
);

/**
 * Handle Shopify OAuth callback
 * GET /api/v1/shopify/callback
 */
router.get(
  '/callback',
  validateQuery(shopifyCallbackSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { code, shop, state } = req.query as Record<string, string>;

    // In a real app, you would:
    // 1. Verify the state parameter
    // 2. Get the tenant ID from the state or session
    // For this demo, we'll create a new tenant

    const result = await shopifyService.completeOAuth(
      shop,
      code,
      'temp-tenant-id' // In real app, get from session/state
    );

    logInfo('Shopify OAuth completed', {
      shop,
      success: result.success,
      webhooksSetup: result.webhooksSetup,
    });

    // Redirect to frontend success page
    res.redirect(`${process.env.FRONTEND_URL}/connect-store/success?shop=${shop}&webhooks=${result.webhooksSetup}`);
  })
);

/**
 * Test Shopify connection
 * GET /api/v1/shopify/test-connection
 */
router.get(
  '/test-connection',
  authenticateToken,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;

    const isConnected = await shopifyService.testConnection(tenantId);

    res.json({
      success: true,
      data: {
        connected: isConnected,
        tenantId,
      },
    });
  })
);

/**
 * Get shop details
 * GET /api/v1/shopify/shop
 */
router.get(
  '/shop',
  authenticateToken,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;

    const shopDetails = await shopifyService.getShopDetails(tenantId);

    res.json({
      success: true,
      data: shopDetails,
    });
  })
);

/**
 * Trigger manual sync
 * POST /api/v1/shopify/sync
 */
router.post(
  '/sync',
  authenticateToken,
  syncRateLimiter,
  validateBody(triggerSyncSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { syncType, options } = req.body;

    logInfo('Manual sync triggered', {
      tenantId,
      syncType,
      options,
      userId: req.user!.id,
    });

    let result;

    switch (syncType) {
      case 'CUSTOMERS':
        result = await ingestionService.syncCustomers(tenantId, options);
        break;
      case 'ORDERS':
        result = await ingestionService.syncOrders(tenantId, options);
        break;
      case 'PRODUCTS':
        result = await ingestionService.syncProducts(tenantId, options);
        break;
      case 'FULL_SYNC':
        result = await ingestionService.fullSync(tenantId);
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid sync type',
        });
    }

    res.json({
      success: true,
      message: 'Sync completed successfully',
      data: result,
    });
  })
);

/**
 * Get API usage limits
 * GET /api/v1/shopify/api-limits
 */
router.get(
  '/api-limits',
  authenticateToken,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;

    const limits = await shopifyService.getApiLimits(tenantId);

    res.json({
      success: true,
      data: limits,
    });
  })
);

/**
 * Reconnect store
 * POST /api/v1/shopify/reconnect
 */
router.post(
  '/reconnect',
  authenticateToken,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { shop } = req.body;

    const installUrl = await shopifyService.reconnectStore(tenantId, shop);

    logInfo('Store reconnection initiated', {
      tenantId,
      shop,
      userId: req.user!.id,
    });

    res.json({
      success: true,
      data: {
        installUrl,
        message: 'Reconnection URL generated. Please complete the OAuth flow.',
      },
    });
  })
);

/**
 * Handle app uninstallation (webhook)
 * POST /api/v1/shopify/app-uninstalled
 */
router.post(
  '/app-uninstalled',
  // Note: This would use webhook verification middleware
  asyncHandler(async (req: Request, res: Response) => {
    const shop = req.headers['x-shopify-shop-domain'] as string;

    if (!shop) {
      return res.status(400).json({
        success: false,
        error: 'Missing shop domain',
      });
    }

    await shopifyService.handleAppUninstall(shop);

    logInfo('App uninstalled', { shop });

    res.json({
      success: true,
      message: 'App uninstallation processed',
    });
  })
);

export default router;