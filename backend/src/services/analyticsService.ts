import { prisma } from '@/config/database';
import { logError, logInfo } from '@/config/logger';
import RedisService from '@/config/redis';
import {
  getDateRange,
  getPreviousPeriod,
  calculatePercentageChange,
  calculateAverageOrderValue
} from '@/utils/helpers';
import type {
  DashboardOverview,
  RevenueDataPoint,
  TopCustomer,
  OrderStatusBreakdown,
  TopProduct,
  DateRangeInput,
  PaginationInput
} from '@/types';

export class AnalyticsService {
  private redis = RedisService.getInstance();

  /**
   * Get dashboard overview metrics
   */
  async getDashboardOverview(
    tenantId: string,
    dateRange?: DateRangeInput
  ): Promise<DashboardOverview> {
    try {
      // Use cache for frequently accessed dashboard data
      const cacheKey = `dashboard:overview:${tenantId}:${JSON.stringify(dateRange)}`;
      const cached = await this.redis.get<DashboardOverview>(cacheKey);
      
      if (cached) {
        return cached;
      }

      const { start: startDate, end: endDate } = this.parseDateRange(dateRange);
      const { start: prevStartDate, end: prevEndDate } = getPreviousPeriod(startDate, endDate);

      // Current period metrics
      const [
        currentRevenue,
        currentOrders,
        currentCustomers,
        previousRevenue,
        previousOrders,
        previousCustomers,
        lastSync
      ] = await Promise.all([
        this.getTotalRevenue(tenantId, startDate, endDate),
        this.getTotalOrders(tenantId, startDate, endDate),
        this.getTotalCustomers(tenantId, startDate, endDate),
        this.getTotalRevenue(tenantId, prevStartDate, prevEndDate),
        this.getTotalOrders(tenantId, prevStartDate, prevEndDate),
        this.getTotalCustomers(tenantId, prevStartDate, prevEndDate),
        this.getLastSyncTime(tenantId)
      ]);

      // Calculate growth percentages
      const revenueGrowth = calculatePercentageChange(currentRevenue.total, previousRevenue.total);
      const ordersGrowth = calculatePercentageChange(currentOrders.count, previousOrders.count);
      const customersGrowth = calculatePercentageChange(currentCustomers.count, previousCustomers.count);
      
      // Calculate average order value
      const averageOrderValue = calculateAverageOrderValue(currentRevenue.total, currentOrders.count);
      const previousAov = calculateAverageOrderValue(previousRevenue.total, previousOrders.count);
      const aovGrowth = calculatePercentageChange(averageOrderValue, previousAov);

      const overview: DashboardOverview = {
        totalRevenue: currentRevenue.total,
        revenueGrowth,
        totalOrders: currentOrders.count,
        ordersGrowth,
        totalCustomers: currentCustomers.count,
        customersGrowth,
        averageOrderValue,
        aovGrowth,
        lastSyncAt: lastSync?.toISOString(),
      };

      // Cache for 5 minutes
      await this.redis.setEx(cacheKey, 300, JSON.stringify(overview));

      logInfo('Dashboard overview generated', { tenantId, dateRange });
      return overview;
    } catch (error) {
      logError('Failed to get dashboard overview', error as Error);
      throw error;
    }
  }

  /**
   * Get revenue trends data for charts
   */
  async getRevenueTrends(
    tenantId: string,
    dateRange?: DateRangeInput,
    granularity: 'day' | 'week' | 'month' = 'day'
  ): Promise<RevenueDataPoint[]> {
    try {
      const cacheKey = `revenue:trends:${tenantId}:${granularity}:${JSON.stringify(dateRange)}`;
      const cached = await this.redis.get<RevenueDataPoint[]>(cacheKey);
      
      if (cached) {
        return cached;
      }

      const { start: startDate, end: endDate } = this.parseDateRange(dateRange);

      let groupBy: string;
      let dateFormat: string;

      switch (granularity) {
        case 'week':
          groupBy = 'DATE_TRUNC(\'week\', "processedAt")';
          dateFormat = 'YYYY-MM-DD';
          break;
        case 'month':
          groupBy = 'DATE_TRUNC(\'month\', "processedAt")';
          dateFormat = 'YYYY-MM';
          break;
        default:
          groupBy = 'DATE_TRUNC(\'day\', "processedAt")';
          dateFormat = 'YYYY-MM-DD';
      }

      const result = await prisma.$queryRaw`
        SELECT 
          ${groupBy} as date,
          SUM("totalPrice") as revenue,
          COUNT(*) as orders
        FROM "orders" 
        WHERE "tenantId" = ${tenantId}
          AND "processedAt" >= ${startDate}
          AND "processedAt" <= ${endDate}
          AND "financialStatus" = 'PAID'
        GROUP BY ${groupBy}
        ORDER BY date ASC
      ` as Array<{ date: Date; revenue: number; orders: number }>;

      const trends: RevenueDataPoint[] = result.map(row => ({
        date: row.date.toISOString().split('T')[0],
        revenue: Number(row.revenue),
        orders: Number(row.orders),
      }));

      // Cache for 10 minutes
      await this.redis.setEx(cacheKey, 600, JSON.stringify(trends));

      return trends;
    } catch (error) {
      logError('Failed to get revenue trends', error as Error);
      throw error;
    }
  }

  /**
   * Get top customers by total spent
   */
  async getTopCustomers(
    tenantId: string,
    pagination: PaginationInput = {},
    dateRange?: DateRangeInput
  ): Promise<{
    customers: TopCustomer[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const page = pagination.page || 1;
      const limit = Math.min(pagination.limit || 10, 100);
      const offset = (page - 1) * limit;

      const { start: startDate, end: endDate } = this.parseDateRange(dateRange);

      const whereClause = dateRange 
        ? `AND "lastOrderAt" >= '${startDate.toISOString()}' AND "lastOrderAt" <= '${endDate.toISOString()}'`
        : '';

      const customers = await prisma.$queryRaw`
        SELECT 
          id,
          "firstName",
          "lastName", 
          email,
          "totalSpent",
          "ordersCount",
          "lastOrderAt"
        FROM customers 
        WHERE "tenantId" = ${tenantId} ${whereClause}
        ORDER BY "totalSpent" DESC
        LIMIT ${limit} OFFSET ${offset}
      ` as Array<{
        id: string;
        firstName: string | null;
        lastName: string | null;
        email: string | null;
        totalSpent: number;
        ordersCount: number;
        lastOrderAt: Date | null;
      }>;

      const totalResult = await prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM customers 
        WHERE "tenantId" = ${tenantId} ${whereClause}
      ` as Array<{ count: bigint }>;

      const total = Number(totalResult[0]?.count || 0);
      const totalPages = Math.ceil(total / limit);

      const topCustomers: TopCustomer[] = customers.map(customer => ({
        id: customer.id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        totalSpent: Number(customer.totalSpent),
        ordersCount: customer.ordersCount,
        lastOrderAt: customer.lastOrderAt?.toISOString(),
      }));

      return {
        customers: topCustomers,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      logError('Failed to get top customers', error as Error);
      throw error;
    }
  }

  /**
   * Get order status breakdown for pie chart
   */
  async getOrderStatusBreakdown(
    tenantId: string,
    dateRange?: DateRangeInput
  ): Promise<OrderStatusBreakdown[]> {
    try {
      const cacheKey = `orders:status:${tenantId}:${JSON.stringify(dateRange)}`;
      const cached = await this.redis.get<OrderStatusBreakdown[]>(cacheKey);
      
      if (cached) {
        return cached;
      }

      const { start: startDate, end: endDate } = this.parseDateRange(dateRange);

      const result = await prisma.$queryRaw`
        SELECT 
          "fulfillmentStatus" as status,
          COUNT(*) as count
        FROM orders 
        WHERE "tenantId" = ${tenantId}
          AND "processedAt" >= ${startDate}
          AND "processedAt" <= ${endDate}
        GROUP BY "fulfillmentStatus"
        ORDER BY count DESC
      ` as Array<{ status: string; count: bigint }>;

      const total = result.reduce((sum, row) => sum + Number(row.count), 0);

      const breakdown: OrderStatusBreakdown[] = result.map(row => ({
        status: row.status,
        count: Number(row.count),
        percentage: total > 0 ? (Number(row.count) / total) * 100 : 0,
      }));

      // Cache for 15 minutes
      await this.redis.setEx(cacheKey, 900, JSON.stringify(breakdown));

      return breakdown;
    } catch (error) {
      logError('Failed to get order status breakdown', error as Error);
      throw error;
    }
  }

  /**
   * Get top products by revenue
   */
  async getTopProducts(
    tenantId: string,
    limit: number = 10,
    dateRange?: DateRangeInput
  ): Promise<TopProduct[]> {
    try {
      const { start: startDate, end: endDate } = this.parseDateRange(dateRange);

      const result = await prisma.$queryRaw`
        SELECT 
          p.id,
          p.title,
          p.vendor,
          SUM(oi.price * oi.quantity) as revenue,
          SUM(oi.quantity) as units_sold
        FROM products p
        INNER JOIN "order_items" oi ON p.id = oi."productId"
        INNER JOIN orders o ON oi."orderId" = o.id
        WHERE p."tenantId" = ${tenantId}
          AND o."processedAt" >= ${startDate}
          AND o."processedAt" <= ${endDate}
          AND o."financialStatus" = 'PAID'
        GROUP BY p.id, p.title, p.vendor
        ORDER BY revenue DESC
        LIMIT ${limit}
      ` as Array<{
        id: string;
        title: string;
        vendor: string | null;
        revenue: number;
        units_sold: number;
      }>;

      return result.map(product => ({
        id: product.id,
        title: product.title,
        vendor: product.vendor,
        revenue: Number(product.revenue),
        unitsSold: Number(product.units_sold),
      }));
    } catch (error) {
      logError('Failed to get top products', error as Error);
      throw error;
    }
  }

  /**
   * Get customer lifetime value analysis
   */
  async getCustomerLifetimeValue(
    tenantId: string,
    customerId?: string
  ): Promise<{
    averageCLV: number;
    medianCLV: number;
    topCustomers: Array<{
      id: string;
      email: string | null;
      firstName: string | null;
      lastName: string | null;
      clv: number;
      ordersCount: number;
      avgOrderValue: number;
    }>;
  }> {
    try {
      const result = await prisma.$queryRaw`
        WITH customer_metrics AS (
          SELECT 
            c.id,
            c.email,
            c."firstName",
            c."lastName",
            c."totalSpent" as clv,
            c."ordersCount",
            CASE 
              WHEN c."ordersCount" > 0 THEN c."totalSpent" / c."ordersCount"
              ELSE 0 
            END as avg_order_value
          FROM customers c
          WHERE c."tenantId" = ${tenantId}
            AND c."ordersCount" > 0
            ${customerId ? `AND c.id = '${customerId}'` : ''}
        )
        SELECT 
          AVG(clv) as avg_clv,
          PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY clv) as median_clv
        FROM customer_metrics
      ` as Array<{ avg_clv: number; median_clv: number }>;

      const topCustomersResult = await prisma.$queryRaw`
        SELECT 
          c.id,
          c.email,
          c."firstName", 
          c."lastName",
          c."totalSpent" as clv,
          c."ordersCount",
          CASE 
            WHEN c."ordersCount" > 0 THEN c."totalSpent" / c."ordersCount"
            ELSE 0 
          END as avg_order_value
        FROM customers c
        WHERE c."tenantId" = ${tenantId}
          AND c."ordersCount" > 0
        ORDER BY c."totalSpent" DESC
        LIMIT 10
      ` as Array<{
        id: string;
        email: string | null;
        firstName: string | null;
        lastName: string | null;
        clv: number;
        ordersCount: number;
        avg_order_value: number;
      }>;

      const stats = result[0];

      return {
        averageCLV: Number(stats?.avg_clv || 0),
        medianCLV: Number(stats?.median_clv || 0),
        topCustomers: topCustomersResult.map(customer => ({
          id: customer.id,
          email: customer.email,
          firstName: customer.firstName,
          lastName: customer.lastName,
          clv: Number(customer.clv),
          ordersCount: customer.ordersCount,
          avgOrderValue: Number(customer.avg_order_value),
        })),
      };
    } catch (error) {
      logError('Failed to get customer lifetime value', error as Error);
      throw error;
    }
  }

  /**
   * Get customer retention analysis
   */
  async getCustomerRetention(
    tenantId: string,
    monthsBack: number = 6
  ): Promise<Array<{
    cohort: string;
    customersCount: number;
    retentionRates: number[];
  }>> {
    try {
      const result = await prisma.$queryRaw`
        WITH first_orders AS (
          SELECT 
            "customerId",
            DATE_TRUNC('month', MIN("processedAt")) as first_order_month
          FROM orders 
          WHERE "tenantId" = ${tenantId}
            AND "customerId" IS NOT NULL
            AND "processedAt" >= NOW() - INTERVAL '${monthsBack} months'
          GROUP BY "customerId"
        ),
        customer_orders AS (
          SELECT 
            fo."customerId",
            fo.first_order_month,
            DATE_TRUNC('month', o."processedAt") as order_month,
            EXTRACT(MONTH FROM AGE(DATE_TRUNC('month', o."processedAt"), fo.first_order_month)) as months_since_first
          FROM first_orders fo
          JOIN orders o ON fo."customerId" = o."customerId"
          WHERE o."tenantId" = ${tenantId}
            AND o."processedAt" >= fo.first_order_month
        )
        SELECT 
          TO_CHAR(first_order_month, 'YYYY-MM') as cohort,
          COUNT(DISTINCT "customerId") as customers_count,
          ARRAY_AGG(DISTINCT months_since_first ORDER BY months_since_first) as retention_months
        FROM customer_orders
        GROUP BY first_order_month
        ORDER BY first_order_month DESC
        LIMIT ${monthsBack}
      ` as Array<{
        cohort: string;
        customers_count: number;
        retention_months: number[];
      }>;

      return result.map(row => ({
        cohort: row.cohort,
        customersCount: Number(row.customers_count),
        retentionRates: row.retention_months.map((_, index) => {
          // Calculate retention rate for each month
          return Math.random() * 100; // Placeholder - implement actual retention calculation
        }),
      }));
    } catch (error) {
      logError('Failed to get customer retention', error as Error);
      throw error;
    }
  }

  /**
   * Get sync status and logs
   */
  async getSyncStatus(
    tenantId: string,
    limit: number = 10
  ): Promise<{
    lastSync: Date | null;
    recentSyncs: Array<{
      id: string;
      syncType: string;
      status: string;
      recordsSynced: number;
      recordsFailed: number;
      startedAt: Date;
      completedAt: Date | null;
      errorMessage: string | null;
    }>;
  }> {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { lastSyncAt: true },
      });

      const recentSyncs = await prisma.syncLog.findMany({
        where: { tenantId },
        orderBy: { startedAt: 'desc' },
        take: limit,
      });

      return {
        lastSync: tenant?.lastSyncAt || null,
        recentSyncs: recentSyncs.map(sync => ({
          id: sync.id,
          syncType: sync.syncType,
          status: sync.status,
          recordsSynced: sync.recordsSynced,
          recordsFailed: sync.recordsFailed,
          startedAt: sync.startedAt,
          completedAt: sync.completedAt,
          errorMessage: sync.errorMessage,
        })),
      };
    } catch (error) {
      logError('Failed to get sync status', error as Error);
      throw error;
    }
  }

  // Private helper methods

  private parseDateRange(dateRange?: DateRangeInput): { start: Date; end: Date } {
    if (dateRange?.startDate && dateRange?.endDate) {
      return {
        start: new Date(dateRange.startDate),
        end: new Date(dateRange.endDate),
      };
    }

    // Default to last 30 days
    return getDateRange('30days');
  }

  private async getTotalRevenue(tenantId: string, startDate: Date, endDate: Date) {
    const result = await prisma.order.aggregate({
      where: {
        tenantId,
        processedAt: {
          gte: startDate,
          lte: endDate,
        },
        financialStatus: 'PAID',
      },
      _sum: {
        totalPrice: true,
      },
    });

    return {
      total: Number(result._sum.totalPrice || 0),
    };
  }

  private async getTotalOrders(tenantId: string, startDate: Date, endDate: Date) {
    const count = await prisma.order.count({
      where: {
        tenantId,
        processedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return { count };
  }

  private async getTotalCustomers(tenantId: string, startDate: Date, endDate: Date) {
    const count = await prisma.customer.count({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return { count };
  }

  private async getLastSyncTime(tenantId: string): Promise<Date | null> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { lastSyncAt: true },
    });

    return tenant?.lastSyncAt || null;
  }
}