import * as crypto from 'node:crypto';
import { config } from '@/config';
import { logError } from '@/config/logger';

/**
 * Generate Shopify OAuth install URL
 */
export const generateInstallUrl = (shop: string, state?: string): string => {
  const shopifyDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const params = new URLSearchParams({
    client_id: config.shopify.apiKey,
    scope: config.shopify.scopes,
    redirect_uri: `${config.shopify.appUrl}/api/v1/shopify/callback`,
    state: state || generateState(),
  });

  return `https://${shopifyDomain}/admin/oauth/authorize?${params.toString()}`;
};

/**
 * Generate state parameter for OAuth flow
 */
export const generateState = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Exchange authorization code for access token
 */
export const exchangeCodeForToken = async (shop: string, code: string): Promise<string> => {
  const shopifyDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  try {
    const response = await fetch(`https://${shopifyDomain}/admin/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: config.shopify.apiKey,
        client_secret: config.shopify.apiSecret,
        code,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to exchange code for token: ${error}`);
    }

    const data: any = await response.json();
    return data.access_token;
  } catch (error) {
    logError('Failed to exchange code for token', error as Error);
    throw error;
  }
};

/**
 * Verify OAuth callback parameters
 */
export const verifyOAuthCallback = (query: Record<string, string>): boolean => {
  const { hmac, ...params } = query;
  
  if (!hmac) {
    return false;
  }

  // Create sorted query string without hmac
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');

  // Generate HMAC
  const computedHmac = crypto
    .createHmac('sha256', config.shopify.apiSecret)
    .update(sortedParams)
    .digest('hex');

  return computedHmac === hmac;
};

/**
 * Get shop information from Shopify API
 */
export const getShopInfo = async (shop: string, accessToken: string) => {
  const shopifyDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  try {
    const response = await fetch(`https://${shopifyDomain}/admin/api/2023-10/shop.json`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to fetch shop info: ${error}`);
    }

    const data: any = await response.json();
    return data.shop;
  } catch (error) {
    logError('Failed to get shop info', error as Error);
    throw error;
  }
};

/**
 * Setup Shopify webhooks for a store
 */
export const setupWebhooks = async (shop: string, accessToken: string): Promise<boolean> => {
  const shopifyDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const webhooks = [
    {
      topic: 'orders/create',
      address: `${config.shopify.appUrl}/api/v1/webhooks/orders/create`,
    },
    {
      topic: 'orders/updated',
      address: `${config.shopify.appUrl}/api/v1/webhooks/orders/updated`,
    },
    {
      topic: 'orders/cancelled',
      address: `${config.shopify.appUrl}/api/v1/webhooks/orders/cancelled`,
    },
    {
      topic: 'customers/create',
      address: `${config.shopify.appUrl}/api/v1/webhooks/customers/create`,
    },
    {
      topic: 'customers/update',
      address: `${config.shopify.appUrl}/api/v1/webhooks/customers/update`,
    },
    {
      topic: 'products/create',
      address: `${config.shopify.appUrl}/api/v1/webhooks/products/create`,
    },
    {
      topic: 'products/update',
      address: `${config.shopify.appUrl}/api/v1/webhooks/products/update`,
    },
    {
      topic: 'app/uninstalled',
      address: `${config.shopify.appUrl}/api/v1/webhooks/app/uninstalled`,
    },
  ];

  try {
    for (const webhook of webhooks) {
      const response = await fetch(`https://${shopifyDomain}/admin/api/2023-10/webhooks.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          webhook: {
            topic: webhook.topic,
            address: webhook.address,
            format: 'json',
          },
        }),
      });

      if (!response.ok) {
        logError(`Failed to create webhook ${webhook.topic}`, { 
          status: response.status,
          statusText: response.statusText,
          body: await response.text()
        });
        return false;
      }
    }

    return true;
  } catch (error) {
    logError('Error setting up webhooks', error as Error);
    return false;
  }
};

/**
 * Delete all webhooks for a store
 */
export const deleteWebhooks = async (shop: string, accessToken: string): Promise<boolean> => {
  const shopifyDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  try {
    // Get all webhooks
    const response = await fetch(`https://${shopifyDomain}/admin/api/2023-10/webhooks.json`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return false;
    }

    const data: any = await response.json();
    const webhooks = data.webhooks || [];

    // Delete each webhook
    for (const webhook of webhooks) {
      await fetch(`https://${shopifyDomain}/admin/api/2023-10/webhooks/${webhook.id}.json`, {
        method: 'DELETE',
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
        },
      });
    }

    return true;
  } catch (error) {
    logError('Error deleting webhooks', error as Error);
    return false;
  }
};

/**
 * Test Shopify API connection
 */
export const testApiConnection = async (shop: string, accessToken: string): Promise<boolean> => {
  try {
    await getShopInfo(shop, accessToken);
    return true;
  } catch (error) {
    return false;
  }
};