import { config } from '@/config';
import { prisma } from '@/config/database';
import { logError, logInfo } from '@/config/logger';
import { encrypt, decrypt } from '@/utils/encryption';
import { 
  generateInstallUrl,
  exchangeCodeForToken,
  verifyOAuthCallback,
  getShopInfo,
  setupWebhooks,
  testApiConnection 
} from '@/utils/shopifyAuth';
import {
  ShopifyApiError,
  NotFoundError,
  ConflictError,
  BadRequestError,
  InternalServerError
} from '@/utils/errors';
import { retryWithBackoff } from '@/utils/helpers';
import type {
  ShopifyCustomer,
  ShopifyOrder,
  ShopifyProduct,
  SyncJobData
} from '@/types';

export class ShopifyService {
  /**
   * Generate Shopify OAuth installation URL
   */
  async generateOAuthUrl(shop: string): Promise<string> {
    try {
      // Validate shop domain format
      const shopDomainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.myshopify\.com$/;
      if (!shopDomainRegex.test(shop)) {
        throw new BadRequestError('Invalid shop domain format');
      }

      // Check if shop is already connected
      const existingTenant = await prisma.tenant.findUnique({
        where: { shopifyDomain: shop },
      });

      if (existingTenant) {
        throw new ConflictError('This shop is already connected to another account');
      }

      const installUrl = generateInstallUrl(shop);
      
      logInfo('Generated Shopify OAuth URL', { shop, installUrl });
      return installUrl;
    } catch (error) {
      logError('Failed to generate OAuth URL', error as Error);
      throw error;
    }
  }

  /**
   * Complete Shopify OAuth flow
   */
  async completeOAuth(
    shop: string,
    code: string,
    tenantId: string
  ): Promise<{ success: boolean; webhooksSetup: boolean }> {
    try {
      // Exchange code for access token
      const accessToken = await exchangeCodeForToken(shop, code);
      
      // Get shop information
      const shopInfo = await getShopInfo(shop, accessToken);
      
      // Encrypt and store access token
      const encryptedToken = encrypt(accessToken);
      
      // Update tenant with shop information
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          shopifyDomain: shop,
          shopName: shopInfo.name || shop.replace('.myshopify.com', ''),
          accessToken: encryptedToken,
          shopifyShopId: shopInfo.id?.toString(),
          email: shopInfo.email,
          country: shopInfo.country_name,
          currency: shopInfo.currency,
          timezone: shopInfo.timezone,
          planName: shopInfo.plan_name,
          isActive: true,
        },
      });

      // Setup webhooks
      const webhooksSetup = await setupWebhooks(shop, accessToken);
      
      if (webhooksSetup) {
        await prisma.tenant.update({
          where: { id: tenantId },
          data: { webhooksSetup: true },
        });
      }

      logInfo('Shopify OAuth completed successfully', {
        shop,
        tenantId,
        webhooksSetup,
      });

      return { success: true, webhooksSetup };
    } catch (error) {
      logError('Failed to complete OAuth flow', error as Error);
      throw error;
    }
  }

  /**
   * Test Shopify API connection for a tenant
   */
  async testConnection(tenantId: string): Promise<boolean> {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
      });

      if (!tenant) {
        throw new NotFoundError('Tenant not found');
      }

      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found for tenant');
      }

      const accessToken = decrypt(tenant.accessToken);
      const isConnected = await testApiConnection(tenant.shopifyDomain, accessToken);

      logInfo('Shopify connection test', {
        tenantId,
        shop: tenant.shopifyDomain,
        connected: isConnected,
      });

      return isConnected;
    } catch (error) {
      logError('Connection test failed', error as Error);
      return false;
    }
  }

  /**
   * Fetch customers from Shopify
   */
  async fetchCustomers(
    tenantId: string,
    options: {
      limit?: number;
      sinceId?: string;
      createdAtMin?: string;
      updatedAtMin?: string;
    } = {}
  ): Promise<ShopifyCustomer[]> {
    try {
      const tenant = await this.getTenantWithToken(tenantId);
      
      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found');
      }
      
      const accessToken = decrypt(tenant.accessToken);

      const params = new URLSearchParams({
        limit: (options.limit || 250).toString(),
        ...(options.sinceId && { since_id: options.sinceId }),
        ...(options.createdAtMin && { created_at_min: options.createdAtMin }),
        ...(options.updatedAtMin && { updated_at_min: options.updatedAtMin }),
      });

      const url = `https://${tenant.shopifyDomain}/admin/api/2023-10/customers.json?${params}`;
      
      const response: any = await retryWithBackoff(async () => {
        const res = await fetch(url, {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new ShopifyApiError(
            `Failed to fetch customers: ${errorText}`,
            res.status
          );
        }

        return res.json();
      });

      logInfo('Fetched customers from Shopify', {
        tenantId,
        count: response.customers?.length || 0,
      });

      return response.customers || [];
    } catch (error) {
      logError('Failed to fetch customers', error as Error);
      throw error;
    }
  }

  /**
   * Fetch orders from Shopify
   */
  async fetchOrders(
    tenantId: string,
    options: {
      limit?: number;
      sinceId?: string;
      createdAtMin?: string;
      updatedAtMin?: string;
      status?: string;
    } = {}
  ): Promise<ShopifyOrder[]> {
    try {
      const tenant = await this.getTenantWithToken(tenantId);
      
      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found');
      }
      
      const accessToken = decrypt(tenant.accessToken);

      const params = new URLSearchParams({
        limit: (options.limit || 250).toString(),
        status: options.status || 'any',
        ...(options.sinceId && { since_id: options.sinceId }),
        ...(options.createdAtMin && { created_at_min: options.createdAtMin }),
        ...(options.updatedAtMin && { updated_at_min: options.updatedAtMin }),
      });

      const url = `https://${tenant.shopifyDomain}/admin/api/2023-10/orders.json?${params}`;
      
      const response: any = await retryWithBackoff(async () => {
        const res = await fetch(url, {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new ShopifyApiError(
            `Failed to fetch orders: ${errorText}`,
            res.status
          );
        }

        return res.json();
      });

      logInfo('Fetched orders from Shopify', {
        tenantId,
        count: response.orders?.length || 0,
      });

      return response.orders || [];
    } catch (error) {
      logError('Failed to fetch orders', error as Error);
      throw error;
    }
  }

  /**
   * Fetch products from Shopify
   */
  async fetchProducts(
    tenantId: string,
    options: {
      limit?: number;
      sinceId?: string;
      createdAtMin?: string;
      updatedAtMin?: string;
    } = {}
  ): Promise<ShopifyProduct[]> {
    try {
      const tenant = await this.getTenantWithToken(tenantId);
      
      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found');
      }
      
      const accessToken = decrypt(tenant.accessToken);

      const params = new URLSearchParams({
        limit: (options.limit || 250).toString(),
        ...(options.sinceId && { since_id: options.sinceId }),
        ...(options.createdAtMin && { created_at_min: options.createdAtMin }),
        ...(options.updatedAtMin && { updated_at_min: options.updatedAtMin }),
      });

      const url = `https://${tenant.shopifyDomain}/admin/api/2023-10/products.json?${params}`;
      
      const response: any = await retryWithBackoff(async () => {
        const res = await fetch(url, {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new ShopifyApiError(
            `Failed to fetch products: ${errorText}`,
            res.status
          );
        }

        return res.json();
      });

      logInfo('Fetched products from Shopify', {
        tenantId,
        count: response.products?.length || 0,
      });

      return response.products || [];
    } catch (error) {
      logError('Failed to fetch products', error as Error);
      throw error;
    }
  }

  /**
   * Get shop information
   */
  async getShopDetails(tenantId: string) {
    try {
      const tenant = await this.getTenantWithToken(tenantId);
      
      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found');
      }
      
      const accessToken = decrypt(tenant.accessToken);

      const shopInfo = await getShopInfo(tenant.shopifyDomain, accessToken);

      return {
        id: shopInfo.id,
        name: shopInfo.name,
        email: shopInfo.email,
        domain: shopInfo.domain,
        country: shopInfo.country_name,
        currency: shopInfo.currency,
        timezone: shopInfo.timezone,
        planName: shopInfo.plan_name,
        createdAt: shopInfo.created_at,
        updatedAt: shopInfo.updated_at,
      };
    } catch (error) {
      logError('Failed to get shop details', error as Error);
      throw error;
    }
  }

  /**
   * Reconnect a store (refresh access token)
   */
  async reconnectStore(tenantId: string, shop: string): Promise<string> {
    try {
      // Generate new OAuth URL
      const installUrl = generateInstallUrl(shop);

      // Mark tenant as needing reconnection
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          isActive: false,
          webhooksSetup: false,
        },
      });

      logInfo('Store reconnection initiated', {
        tenantId,
        shop,
        installUrl,
      });

      return installUrl;
    } catch (error) {
      logError('Failed to initiate store reconnection', error as Error);
      throw error;
    }
  }

  /**
   * Handle app uninstallation
   */
  async handleAppUninstall(shop: string): Promise<void> {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { shopifyDomain: shop },
      });

      if (!tenant) {
        logError('Tenant not found for app uninstall', { shop });
        return;
      }

      // Deactivate tenant and clear access token
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          isActive: false,
          accessToken: '',
          webhooksSetup: false,
          lastSyncAt: null,
        },
      });

      // Deactivate all users for this tenant
      await prisma.user.updateMany({
        where: { tenantId: tenant.id },
        data: { isActive: false },
      });

      logInfo('App uninstalled successfully', {
        tenantId: tenant.id,
        shop,
      });
    } catch (error) {
      logError('Failed to handle app uninstall', error as Error);
      throw error;
    }
  }

  /**
   * Get tenant with decrypted access token
   */
  private async getTenantWithToken(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new NotFoundError('Tenant not found');
    }

    if (!tenant.isActive) {
      throw new BadRequestError('Tenant is inactive');
    }

    if (!tenant.accessToken) {
      throw new BadRequestError('No access token found');
    }

    return tenant;
  }

  /**
   * Get API call limits for a tenant
   */
  async getApiLimits(tenantId: string): Promise<{
    callLimit: number;
    callsUsed: number;
    callsRemaining: number;
  }> {
    try {
      const tenant = await this.getTenantWithToken(tenantId);
      
      if (!tenant.accessToken) {
        throw new BadRequestError('No access token found');
      }
      
      const accessToken = decrypt(tenant.accessToken);

      const response = await fetch(
        `https://${tenant.shopifyDomain}/admin/api/2023-10/shop.json`,
        {
          headers: {
            'X-Shopify-Access-Token': accessToken,
            'Content-Type': 'application/json',
          },
        }
      );

      const callLimit = parseInt(response.headers.get('X-Shopify-Shop-Api-Call-Limit') || '40');
      const bucketSize = parseInt(response.headers.get('X-Shopify-Shop-Api-Call-Bucket-Size') || '40');

      return {
        callLimit,
        callsUsed: callLimit - bucketSize,
        callsRemaining: bucketSize,
      };
    } catch (error) {
      logError('Failed to get API limits', error as Error);
      return {
        callLimit: 40,
        callsUsed: 0,
        callsRemaining: 40,
      };
    }
  }
}