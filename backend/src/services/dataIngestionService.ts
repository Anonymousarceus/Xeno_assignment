import { prisma } from '@/config/database';
import { logError, logInfo } from '@/config/logger';
import { ShopifyService } from './shopifyService';
import {
  DatabaseError,
  NotFoundError,
  InternalServerError
} from '@/utils/errors';
import { chunkArray } from '@/utils/helpers';
import type {
  ShopifyCustomer,
  ShopifyOrder,
  ShopifyProduct,
  ShopifyLineItem,
  SyncJobData
} from '@/types';

export class DataIngestionService {
  private shopifyService: ShopifyService;

  constructor() {
    this.shopifyService = new ShopifyService();
  }

  /**
   * Sync customers data for a tenant
   */
  async syncCustomers(tenantId: string, options: {
    sinceId?: string;
    createdAtMin?: string;
    updatedAtMin?: string;
    batchSize?: number;
  } = {}): Promise<{
    totalFetched: number;
    totalSynced: number;
    totalFailed: number;
    errors: string[];
  }> {
    const syncLog = await this.createSyncLog(tenantId, 'CUSTOMERS');
    const errors: string[] = [];
    let totalFetched = 0;
    let totalSynced = 0;
    let totalFailed = 0;

    try {
      logInfo('Starting customer sync', { tenantId, options });

      // Fetch customers from Shopify
      const customers = await this.shopifyService.fetchCustomers(tenantId, options);
      totalFetched = customers.length;

      if (customers.length === 0) {
        await this.completeSyncLog(syncLog.id, 'COMPLETED', {
          totalRecords: 0,
          recordsSynced: 0,
          recordsFailed: 0,
        });
        return { totalFetched, totalSynced, totalFailed, errors };
      }

      // Process customers in batches
      const batchSize = options.batchSize || 100;
      const batches = chunkArray(customers, batchSize);

      for (const batch of batches) {
        const { synced, failed, batchErrors } = await this.processCustomersBatch(tenantId, batch);
        totalSynced += synced;
        totalFailed += failed;
        errors.push(...batchErrors);
      }

      // Update last sync timestamp
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { lastSyncAt: new Date() },
      });

      await this.completeSyncLog(syncLog.id, 'COMPLETED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        ...(errors.length > 0 && { errorMessage: errors.join('; ') }),
      });

      logInfo('Customer sync completed', {
        tenantId,
        totalFetched,
        totalSynced,
        totalFailed,
        errorCount: errors.length,
      });

      return { totalFetched, totalSynced, totalFailed, errors };
    } catch (error) {
      logError('Customer sync failed', error as Error);
      
      await this.completeSyncLog(syncLog.id, 'FAILED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  /**
   * Sync orders data for a tenant
   */
  async syncOrders(tenantId: string, options: {
    sinceId?: string;
    createdAtMin?: string;
    updatedAtMin?: string;
    status?: string;
    batchSize?: number;
  } = {}): Promise<{
    totalFetched: number;
    totalSynced: number;
    totalFailed: number;
    errors: string[];
  }> {
    const syncLog = await this.createSyncLog(tenantId, 'ORDERS');
    const errors: string[] = [];
    let totalFetched = 0;
    let totalSynced = 0;
    let totalFailed = 0;

    try {
      logInfo('Starting order sync', { tenantId, options });

      const orders = await this.shopifyService.fetchOrders(tenantId, options);
      totalFetched = orders.length;

      if (orders.length === 0) {
        await this.completeSyncLog(syncLog.id, 'COMPLETED', {
          totalRecords: 0,
          recordsSynced: 0,
          recordsFailed: 0,
        });
        return { totalFetched, totalSynced, totalFailed, errors };
      }

      const batchSize = options.batchSize || 50;
      const batches = chunkArray(orders, batchSize);

      for (const batch of batches) {
        const { synced, failed, batchErrors } = await this.processOrdersBatch(tenantId, batch);
        totalSynced += synced;
        totalFailed += failed;
        errors.push(...batchErrors);
      }

      await prisma.tenant.update({
        where: { id: tenantId },
        data: { lastSyncAt: new Date() },
      });

      await this.completeSyncLog(syncLog.id, 'COMPLETED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        ...(errors.length > 0 && { errorMessage: errors.join('; ') }),
      });

      logInfo('Order sync completed', {
        tenantId,
        totalFetched,
        totalSynced,
        totalFailed,
        errorCount: errors.length,
      });

      return { totalFetched, totalSynced, totalFailed, errors };
    } catch (error) {
      logError('Order sync failed', error as Error);
      
      await this.completeSyncLog(syncLog.id, 'FAILED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  /**
   * Sync products data for a tenant
   */
  async syncProducts(tenantId: string, options: {
    sinceId?: string;
    createdAtMin?: string;
    updatedAtMin?: string;
    batchSize?: number;
  } = {}): Promise<{
    totalFetched: number;
    totalSynced: number;
    totalFailed: number;
    errors: string[];
  }> {
    const syncLog = await this.createSyncLog(tenantId, 'PRODUCTS');
    const errors: string[] = [];
    let totalFetched = 0;
    let totalSynced = 0;
    let totalFailed = 0;

    try {
      logInfo('Starting product sync', { tenantId, options });

      const products = await this.shopifyService.fetchProducts(tenantId, options);
      totalFetched = products.length;

      if (products.length === 0) {
        await this.completeSyncLog(syncLog.id, 'COMPLETED', {
          totalRecords: 0,
          recordsSynced: 0,
          recordsFailed: 0,
        });
        return { totalFetched, totalSynced, totalFailed, errors };
      }

      const batchSize = options.batchSize || 100;
      const batches = chunkArray(products, batchSize);

      for (const batch of batches) {
        const { synced, failed, batchErrors } = await this.processProductsBatch(tenantId, batch);
        totalSynced += synced;
        totalFailed += failed;
        errors.push(...batchErrors);
      }

      await prisma.tenant.update({
        where: { id: tenantId },
        data: { lastSyncAt: new Date() },
      });

      await this.completeSyncLog(syncLog.id, 'COMPLETED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        ...(errors.length > 0 && { errorMessage: errors.join('; ') }),
      });

      logInfo('Product sync completed', {
        tenantId,
        totalFetched,
        totalSynced,
        totalFailed,
        errorCount: errors.length,
      });

      return { totalFetched, totalSynced, totalFailed, errors };
    } catch (error) {
      logError('Product sync failed', error as Error);
      
      await this.completeSyncLog(syncLog.id, 'FAILED', {
        totalRecords: totalFetched,
        recordsSynced: totalSynced,
        recordsFailed: totalFailed,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  /**
   * Process customers batch
   */
  private async processCustomersBatch(
    tenantId: string,
    customers: ShopifyCustomer[]
  ): Promise<{
    synced: number;
    failed: number;
    batchErrors: string[];
  }> {
    const errors: string[] = [];
    let synced = 0;
    let failed = 0;

    try {
      const customerData = customers.map(customer => ({
        shopifyCustomerId: customer.id.toString(),
        email: customer.email || null,
        firstName: customer.first_name || null,
        lastName: customer.last_name || null,
        phone: customer.phone || null,
        acceptsMarketing: customer.accepts_marketing || false,
        totalSpent: parseFloat(customer.total_spent || '0'),
        ordersCount: customer.orders_count || 0,
        averageOrderValue: customer.orders_count > 0 
          ? parseFloat(customer.total_spent || '0') / customer.orders_count 
          : 0,
        lastOrderAt: customer.last_order_id ? new Date(customer.created_at) : null,
        tags: customer.tags || null,
        city: customer.default_address?.city || null,
        province: customer.default_address?.province || null,
        country: customer.default_address?.country || null,
        zipCode: customer.default_address?.zip || null,
        tenantId,
        createdAt: new Date(customer.created_at),
        updatedAt: new Date(customer.updated_at),
      }));

      // Use upsert to handle duplicates
      for (const data of customerData) {
        try {
          await prisma.customer.upsert({
            where: {
              tenantId_shopifyCustomerId: {
                tenantId,
                shopifyCustomerId: data.shopifyCustomerId,
              },
            },
            update: {
              email: data.email,
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              acceptsMarketing: data.acceptsMarketing,
              totalSpent: data.totalSpent,
              ordersCount: data.ordersCount,
              averageOrderValue: data.averageOrderValue,
              lastOrderAt: data.lastOrderAt,
              tags: data.tags,
              city: data.city,
              province: data.province,
              country: data.country,
              zipCode: data.zipCode,
              updatedAt: data.updatedAt,
            },
            create: data,
          });
          synced++;
        } catch (error) {
          failed++;
          errors.push(`Customer ${data.shopifyCustomerId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
    } catch (error) {
      logError('Customer batch processing failed', error as Error);
      throw error;
    }

    return { synced, failed, batchErrors: errors };
  }

  /**
   * Process orders batch
   */
  private async processOrdersBatch(
    tenantId: string,
    orders: ShopifyOrder[]
  ): Promise<{
    synced: number;
    failed: number;
    batchErrors: string[];
  }> {
    const errors: string[] = [];
    let synced = 0;
    let failed = 0;

    for (const order of orders) {
      try {
        // Find associated customer
        let customerId: string | null = null;
        if (order.customer?.id) {
          const customer = await prisma.customer.findFirst({
            where: {
              tenantId,
              shopifyCustomerId: order.customer.id.toString(),
            },
          });
          customerId = customer?.id || null;
        }

        const orderData = {
          shopifyOrderId: order.id.toString(),
          orderNumber: order.name,
          email: order.email || null,
          phone: order.phone || null,
          totalPrice: parseFloat(order.total_price),
          subtotalPrice: parseFloat(order.subtotal_price),
          totalDiscounts: parseFloat(order.total_discounts || '0'),
          totalTax: parseFloat(order.total_tax),
          currency: order.currency,
          financialStatus: this.mapFinancialStatus(order.financial_status),
          fulfillmentStatus: this.mapFulfillmentStatus(order.fulfillment_status),
          tags: order.tags || null,
          note: order.note || null,
          gateway: order.gateway || null,
          test: order.test || false,
          cancelled: !!order.cancelled_at,
          cancelledAt: order.cancelled_at ? new Date(order.cancelled_at) : null,
          cancelReason: order.cancel_reason || null,
          shippingAddress: order.shipping_address ? JSON.stringify(order.shipping_address) : null,
          billingAddress: order.billing_address ? JSON.stringify(order.billing_address) : null,
          processedAt: order.processed_at ? new Date(order.processed_at) : null,
          tenantId,
          customerId,
          createdAt: new Date(order.created_at),
          updatedAt: new Date(order.updated_at),
        };

        const dbOrder = await prisma.order.upsert({
          where: {
            tenantId_shopifyOrderId: {
              tenantId,
              shopifyOrderId: orderData.shopifyOrderId,
            },
          },
          update: {
            ...orderData,
            customerId: orderData.customerId,
          },
          create: orderData,
        });

        // Process line items
        if (order.line_items && order.line_items.length > 0) {
          await this.processLineItems(dbOrder.id, order.line_items, tenantId);
        }

        synced++;
      } catch (error) {
        failed++;
        errors.push(`Order ${order.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        logError('Order processing failed', error as Error);
      }
    }

    return { synced, failed, batchErrors: errors };
  }

  /**
   * Process products batch
   */
  private async processProductsBatch(
    tenantId: string,
    products: ShopifyProduct[]
  ): Promise<{
    synced: number;
    failed: number;
    batchErrors: string[];
  }> {
    const errors: string[] = [];
    let synced = 0;
    let failed = 0;

    for (const product of products) {
      try {
        const variant = product.variants?.[0]; // Use first variant for main product data
        
        const productData = {
          shopifyProductId: product.id.toString(),
          title: product.title,
          vendor: product.vendor || null,
          productType: product.product_type || null,
          handle: product.handle || null,
          status: product.status,
          price: variant ? parseFloat(variant.price) : 0,
          compareAtPrice: variant?.compare_at_price ? parseFloat(variant.compare_at_price) : null,
          inventoryQuantity: variant?.inventory_quantity || 0,
          inventoryPolicy: variant?.inventory_policy || null,
          inventoryTracking: variant?.inventory_management || null,
          tags: product.tags || null,
          images: product.images?.map(img => img.src).join(',') || null,
          sku: variant?.sku || null,
          barcode: variant?.barcode || null,
          weight: variant?.weight ? parseFloat(variant.weight.toString()) : null,
          weightUnit: variant?.weight_unit || null,
          requiresShipping: variant?.requires_shipping ?? true,
          tenantId,
          createdAt: new Date(product.created_at),
          updatedAt: new Date(product.updated_at),
        };

        await prisma.product.upsert({
          where: {
            tenantId_shopifyProductId: {
              tenantId,
              shopifyProductId: productData.shopifyProductId,
            },
          },
          update: {
            ...productData,
            updatedAt: new Date(),
          },
          create: productData,
        });

        synced++;
      } catch (error) {
        failed++;
        errors.push(`Product ${product.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        logError('Product processing failed', error as Error);
      }
    }

    return { synced, failed, batchErrors: errors };
  }

  /**
   * Process line items for an order
   */
  private async processLineItems(
    orderId: string,
    lineItems: ShopifyLineItem[],
    tenantId: string
  ): Promise<void> {
    try {
      // Delete existing line items for this order
      await prisma.orderItem.deleteMany({
        where: { orderId },
      });

      // Create new line items
      for (const item of lineItems) {
        // Find associated product
        let productId: string | null = null;
        if (item.product_id) {
          const product = await prisma.product.findFirst({
            where: {
              tenantId,
              shopifyProductId: item.product_id.toString(),
            },
          });
          productId = product?.id || null;
        }

        const lineItemData = {
          shopifyLineItemId: item.id.toString(),
          title: item.title,
          quantity: item.quantity,
          price: parseFloat(item.price),
          totalDiscount: parseFloat(item.total_discount || '0'),
          sku: item.sku || null,
          vendor: item.vendor || null,
          productExists: item.product_exists,
          grams: item.grams || null,
          requiresShipping: item.requires_shipping,
          taxable: item.taxable,
          giftCard: item.gift_card,
          fulfillmentService: item.fulfillment_service || null,
          fulfillmentStatus: item.fulfillment_status || null,
          variantId: item.variant_id?.toString() || null,
          variantTitle: item.variant_title || null,
          orderId,
          productId,
        };

        await prisma.orderItem.create({
          data: lineItemData,
        });
      }
    } catch (error) {
      logError('Line items processing failed', error as Error);
      throw error;
    }
  }

  /**
   * Create sync log
   */
  private async createSyncLog(tenantId: string, syncType: 'CUSTOMERS' | 'ORDERS' | 'PRODUCTS' | 'FULL_SYNC') {
    return prisma.syncLog.create({
      data: {
        tenantId,
        syncType,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
      },
    });
  }

  /**
   * Complete sync log
   */
  private async completeSyncLog(
    syncLogId: string,
    status: 'COMPLETED' | 'FAILED',
    data: {
      totalRecords: number;
      recordsSynced: number;
      recordsFailed: number;
      errorMessage?: string;
    }
  ) {
    return prisma.syncLog.update({
      where: { id: syncLogId },
      data: {
        status,
        recordsSynced: data.recordsSynced,
        recordsFailed: data.recordsFailed,
        totalRecords: data.totalRecords,
        errorMessage: data.errorMessage || null,
        completedAt: new Date(),
      },
    });
  }

  /**
   * Map Shopify financial status to our enum
   */
  private mapFinancialStatus(status: string): 'PENDING' | 'AUTHORIZED' | 'PARTIALLY_PAID' | 'PAID' | 'PARTIALLY_REFUNDED' | 'REFUNDED' | 'VOIDED' {
    const statusMap: Record<string, any> = {
      pending: 'PENDING',
      authorized: 'AUTHORIZED',
      partially_paid: 'PARTIALLY_PAID',
      paid: 'PAID',
      partially_refunded: 'PARTIALLY_REFUNDED',
      refunded: 'REFUNDED',
      voided: 'VOIDED',
    };
    return statusMap[status] || 'PENDING';
  }

  /**
   * Map Shopify fulfillment status to our enum
   */
  private mapFulfillmentStatus(status: string | null | undefined): 'FULFILLED' | 'PARTIAL' | 'UNFULFILLED' | 'CANCELLED' {
    if (!status) return 'UNFULFILLED';
    
    const statusMap: Record<string, any> = {
      fulfilled: 'FULFILLED',
      partial: 'PARTIAL',
      unfulfilled: 'UNFULFILLED',
      null: 'UNFULFILLED',
      cancelled: 'CANCELLED',
    };
    return statusMap[status] || 'UNFULFILLED';
  }

  /**
   * Full sync for a tenant
   */
  async fullSync(tenantId: string): Promise<{
    customers: { totalFetched: number; totalSynced: number; totalFailed: number; errors: string[] };
    products: { totalFetched: number; totalSynced: number; totalFailed: number; errors: string[] };
    orders: { totalFetched: number; totalSynced: number; totalFailed: number; errors: string[] };
  }> {
    logInfo('Starting full sync', { tenantId });

    const results = {
      customers: { totalFetched: 0, totalSynced: 0, totalFailed: 0, errors: [] as string[] },
      products: { totalFetched: 0, totalSynced: 0, totalFailed: 0, errors: [] as string[] },
      orders: { totalFetched: 0, totalSynced: 0, totalFailed: 0, errors: [] as string[] },
    };

    try {
      // Sync in order: customers -> products -> orders
      results.customers = await this.syncCustomers(tenantId);
      results.products = await this.syncProducts(tenantId);
      results.orders = await this.syncOrders(tenantId);

      logInfo('Full sync completed', {
        tenantId,
        results,
      });

      return results;
    } catch (error) {
      logError('Full sync failed', error as Error);
      throw error;
    }
  }
}