import express from 'express';
import { Request, Response } from 'express';
import { AnalyticsService } from '@/services/analyticsService';
import { authenticateToken } from '@/middleware/auth';
import { 
  validateQuery,
  sanitizeInput 
} from '@/middleware/validation';
import { generalLimiter } from '@/middleware/rateLimiter';
import { 
  dashboardOverviewSchema,
  revenueTrendsSchema,
  topCustomersSchema,
  paginationSchema,
  dateRangeSchema
} from '@/validators';
import { asyncHandler } from '@/middleware/errorHandler';
import { logInfo } from '@/config/logger';
import type { AuthenticatedRequest } from '@/types';

const router = express.Router();
const analyticsService = new AnalyticsService();

// Apply middleware
router.use(authenticateToken);
router.use(sanitizeInput);
router.use(generalLimiter);

/**
 * Get dashboard overview metrics
 * GET /api/v1/dashboard/overview
 */
router.get(
  '/overview',
  validateQuery(dashboardOverviewSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const dateRange = req.query as any;

    const overview = await analyticsService.getDashboardOverview(tenantId, dateRange);

    res.json({
      success: true,
      data: overview,
    });
  })
);

/**
 * Get revenue trends for charts
 * GET /api/v1/dashboard/revenue-trends
 */
router.get(
  '/revenue-trends',
  validateQuery(revenueTrendsSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { granularity, ...dateRange } = req.query as any;

    const trends = await analyticsService.getRevenueTrends(
      tenantId,
      dateRange,
      granularity
    );

    res.json({
      success: true,
      data: trends,
    });
  })
);

/**
 * Get top customers
 * GET /api/v1/dashboard/top-customers
 */
router.get(
  '/top-customers',
  validateQuery(topCustomersSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { page, limit, ...dateRange } = req.query as any;

    const result = await analyticsService.getTopCustomers(
      tenantId,
      { page, limit },
      dateRange
    );

    res.json({
      success: true,
      data: result.customers,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  })
);

/**
 * Get order status breakdown
 * GET /api/v1/dashboard/order-status
 */
router.get(
  '/order-status',
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const dateRange = req.query as any;

    const breakdown = await analyticsService.getOrderStatusBreakdown(tenantId, dateRange);

    res.json({
      success: true,
      data: breakdown,
    });
  })
);

/**
 * Get top products
 * GET /api/v1/dashboard/top-products
 */
router.get(
  '/top-products',
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { limit = 10, ...dateRange } = req.query as any;

    const products = await analyticsService.getTopProducts(
      tenantId,
      parseInt(limit, 10),
      dateRange
    );

    res.json({
      success: true,
      data: products,
    });
  })
);

/**
 * Get customer lifetime value analysis
 * GET /api/v1/dashboard/customer-ltv
 */
router.get(
  '/customer-ltv',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { customerId } = req.query;

    const ltvAnalysis = await analyticsService.getCustomerLifetimeValue(
      tenantId,
      customerId as string
    );

    res.json({
      success: true,
      data: ltvAnalysis,
    });
  })
);

/**
 * Get customer retention analysis
 * GET /api/v1/dashboard/retention
 */
router.get(
  '/retention',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { monthsBack = 6 } = req.query;

    const retention = await analyticsService.getCustomerRetention(
      tenantId,
      parseInt(monthsBack as string, 10)
    );

    res.json({
      success: true,
      data: retention,
    });
  })
);

/**
 * Get sync status and recent sync logs
 * GET /api/v1/dashboard/sync-status
 */
router.get(
  '/sync-status',
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { limit = 10 } = req.query;

    const syncStatus = await analyticsService.getSyncStatus(
      tenantId,
      parseInt(limit as string, 10)
    );

    res.json({
      success: true,
      data: syncStatus,
    });
  })
);

/**
 * Get business insights summary
 * GET /api/v1/dashboard/insights
 */
router.get(
  '/insights',
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const dateRange = req.query as any;

    // Gather multiple analytics for insights
    const [
      overview,
      topCustomers,
      topProducts,
      orderStatus
    ] = await Promise.all([
      analyticsService.getDashboardOverview(tenantId, dateRange),
      analyticsService.getTopCustomers(tenantId, { limit: 5 }, dateRange),
      analyticsService.getTopProducts(tenantId, 5, dateRange),
      analyticsService.getOrderStatusBreakdown(tenantId, dateRange)
    ]);

    // Generate business insights
    const insights = {
      performance: {
        revenue: overview.totalRevenue,
        revenueGrowth: overview.revenueGrowth,
        orders: overview.totalOrders,
        ordersGrowth: overview.ordersGrowth,
        aov: overview.averageOrderValue,
        aovGrowth: overview.aovGrowth,
      },
      customerInsights: {
        totalCustomers: overview.totalCustomers,
        customersGrowth: overview.customersGrowth,
        topCustomers: topCustomers.customers.slice(0, 3),
        vipCustomersCount: topCustomers.customers.filter(c => c.totalSpent > 1000).length,
      },
      productInsights: {
        topProducts: topProducts.slice(0, 3),
        totalProductsSold: topProducts.reduce((sum, p) => sum + p.unitsSold, 0),
      },
      operationalInsights: {
        orderStatus,
        fulfillmentRate: orderStatus.find(s => s.status === 'FULFILLED')?.percentage || 0,
        pendingOrders: orderStatus.find(s => s.status === 'UNFULFILLED')?.count || 0,
      },
      recommendations: this.generateRecommendations(overview, topCustomers.customers, orderStatus),
    };

    logInfo('Business insights generated', {
      tenantId,
      dateRange,
      insights: {
        revenue: insights.performance.revenue,
        orders: insights.performance.orders,
        customers: insights.customerInsights.totalCustomers,
      },
    });

    res.json({
      success: true,
      data: insights,
    });
  })
);

/**
 * Export dashboard data
 * GET /api/v1/dashboard/export
 */
router.get(
  '/export',
  validateQuery(dateRangeSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.user!.tenantId;
    const { format = 'json', ...dateRange } = req.query as any;

    const [overview, customers, products] = await Promise.all([
      analyticsService.getDashboardOverview(tenantId, dateRange),
      analyticsService.getTopCustomers(tenantId, { limit: 100 }, dateRange),
      analyticsService.getTopProducts(tenantId, 50, dateRange),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      dateRange,
      overview,
      topCustomers: customers.customers,
      topProducts: products,
    };

    if (format === 'csv') {
      // Convert to CSV format (simplified)
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=dashboard-export.csv');
      
      let csv = 'Metric,Value\n';
      csv += `Total Revenue,${overview.totalRevenue}\n`;
      csv += `Total Orders,${overview.totalOrders}\n`;
      csv += `Total Customers,${overview.totalCustomers}\n`;
      csv += `Average Order Value,${overview.averageOrderValue}\n`;
      
      return res.send(csv);
    }

    res.json({
      success: true,
      data: exportData,
    });
  })
);

// Helper function to generate business recommendations
function generateRecommendations(
  overview: any,
  topCustomers: any[],
  orderStatus: any[]
): string[] {
  const recommendations: string[] = [];

  // Revenue growth recommendations
  if (overview.revenueGrowth < 0) {
    recommendations.push('Revenue is declining. Consider reviewing pricing strategy or marketing campaigns.');
  } else if (overview.revenueGrowth < 10) {
    recommendations.push('Revenue growth is modest. Look for upselling opportunities with existing customers.');
  }

  // Customer recommendations
  if (overview.customersGrowth < 0) {
    recommendations.push('Customer acquisition is declining. Invest in marketing and referral programs.');
  }

  // AOV recommendations
  if (overview.aovGrowth < 0) {
    recommendations.push('Average order value is decreasing. Consider product bundles or free shipping thresholds.');
  }

  // Customer concentration
  if (topCustomers.length > 0) {
    const topCustomerRevenue = topCustomers.slice(0, 3).reduce((sum, c) => sum + c.totalSpent, 0);
    const totalRevenue = overview.totalRevenue;
    if (topCustomerRevenue / totalRevenue > 0.5) {
      recommendations.push('High customer concentration risk. Diversify customer base to reduce dependency.');
    }
  }

  // Fulfillment recommendations
  const unfulfilledOrders = orderStatus.find(s => s.status === 'UNFULFILLED');
  if (unfulfilledOrders && unfulfilledOrders.percentage > 20) {
    recommendations.push('High percentage of unfulfilled orders. Review fulfillment processes and capacity.');
  }

  return recommendations.slice(0, 5); // Limit to top 5 recommendations
}

export default router;