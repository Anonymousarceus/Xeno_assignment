import { z } from 'zod';

// Authentication schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  shopifyDomain: z
    .string()
    .min(1, 'Shopify domain is required')
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.myshopify\.com$/, 'Invalid Shopify domain format'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email format'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
});

// Pagination and query schemas
export const paginationSchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1, 'Page must be at least 1')).optional(),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100, 'Limit must be between 1 and 100')).optional(),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime('Invalid start date format').optional(),
  endDate: z.string().datetime('Invalid end date format').optional(),
});

export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

// Dashboard query schemas
export const dashboardOverviewSchema = z.object({
  ...dateRangeSchema.shape,
});

export const revenueTrendsSchema = z.object({
  ...dateRangeSchema.shape,
  granularity: z.enum(['day', 'week', 'month']).optional(),
});

export const topCustomersSchema = z.object({
  ...paginationSchema.shape,
  ...dateRangeSchema.shape,
});

export const ordersQuerySchema = z.object({
  ...paginationSchema.shape,
  ...dateRangeSchema.shape,
  ...sortSchema.shape,
  status: z.string().optional(),
  search: z.string().optional(),
  customerId: z.string().cuid('Invalid customer ID').optional(),
});

export const customersQuerySchema = z.object({
  ...paginationSchema.shape,
  ...dateRangeSchema.shape,
  ...sortSchema.shape,
  search: z.string().optional(),
});

export const productsQuerySchema = z.object({
  ...paginationSchema.shape,
  ...dateRangeSchema.shape,
  ...sortSchema.shape,
  search: z.string().optional(),
  vendor: z.string().optional(),
  productType: z.string().optional(),
});

// Shopify OAuth schemas
export const shopifyCallbackSchema = z.object({
  code: z.string().min(1, 'Authorization code is required'),
  hmac: z.string().min(1, 'HMAC is required'),
  shop: z.string().min(1, 'Shop domain is required'),
  state: z.string().optional(),
  timestamp: z.string().min(1, 'Timestamp is required'),
});

export const shopifyInstallSchema = z.object({
  shop: z
    .string()
    .min(1, 'Shop domain is required')
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.myshopify\.com$/, 'Invalid shop domain format'),
});

// Webhook schemas
export const webhookHeaderSchema = z.object({
  'x-shopify-topic': z.string().min(1, 'Webhook topic is required'),
  'x-shopify-shop-domain': z.string().min(1, 'Shop domain is required'),
  'x-shopify-hmac-sha256': z.string().min(1, 'HMAC signature is required'),
});

// Sync job schemas
export const triggerSyncSchema = z.object({
  syncType: z.enum(['CUSTOMERS', 'ORDERS', 'PRODUCTS', 'FULL_SYNC']),
  options: z.object({
    sinceId: z.string().optional(),
    limit: z.number().min(1).max(250).optional(),
    createdAtMin: z.string().datetime().optional(),
    updatedAtMin: z.string().datetime().optional(),
  }).optional(),
});

export const syncLogsQuerySchema = z.object({
  ...paginationSchema.shape,
  ...dateRangeSchema.shape,
  syncType: z.enum(['CUSTOMERS', 'ORDERS', 'PRODUCTS', 'FULL_SYNC']).optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED']).optional(),
});

// Tenant settings schemas
export const updateTenantSettingsSchema = z.object({
  shopName: z.string().min(1, 'Shop name is required').optional(),
  email: z.string().email('Invalid email format').optional(),
  timezone: z.string().optional(),
  webhooksSetup: z.boolean().optional(),
});

export const reconnectStoreSchema = z.object({
  shopifyDomain: z
    .string()
    .min(1, 'Shopify domain is required')
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.myshopify\.com$/, 'Invalid Shopify domain format'),
});

// User settings schemas
export const updateUserProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  email: z.string().email('Invalid email format').optional(),
});

// Export validation schemas
export const exportDataSchema = z.object({
  type: z.enum(['customers', 'orders', 'products']),
  format: z.enum(['csv', 'json']),
  ...dateRangeSchema.shape,
  filters: z.record(z.any()).optional(),
});

// Notification settings schemas
export const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  syncFailureAlerts: z.boolean().optional(),
  dailySummaryEmails: z.boolean().optional(),
  slackWebhookUrl: z.string().url('Invalid Slack webhook URL').optional(),
});

// API key schemas (for future API access)
export const createApiKeySchema = z.object({
  name: z.string().min(1, 'API key name is required'),
  permissions: z.array(z.string()).min(1, 'At least one permission is required'),
  expiresAt: z.string().datetime('Invalid expiration date').optional(),
});

export const revokeApiKeySchema = z.object({
  keyId: z.string().cuid('Invalid API key ID'),
});

// Common response validation
export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.string().optional(),
    message: z.string().optional(),
    meta: z.object({
      page: z.number().optional(),
      limit: z.number().optional(),
      total: z.number().optional(),
      totalPages: z.number().optional(),
    }).optional(),
  });

// Custom validation functions
export const validateShopifyDomain = (domain: string): boolean => {
  const shopifyDomainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.myshopify\.com$/;
  return shopifyDomainRegex.test(domain);
};

export const validateCuid = (id: string): boolean => {
  const cuidRegex = /^[a-z0-9]{20,}$/;
  return cuidRegex.test(id);
};

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  // At least 8 characters, one lowercase, one uppercase, one number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return passwordRegex.test(password);
};

// Type exports for use in controllers
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type DateRangeInput = z.infer<typeof dateRangeSchema>;
export type OrdersQueryInput = z.infer<typeof ordersQuerySchema>;
export type CustomersQueryInput = z.infer<typeof customersQuerySchema>;
export type ProductsQueryInput = z.infer<typeof productsQuerySchema>;
export type ShopifyCallbackInput = z.infer<typeof shopifyCallbackSchema>;
export type ShopifyInstallInput = z.infer<typeof shopifyInstallSchema>;
export type TriggerSyncInput = z.infer<typeof triggerSyncSchema>;
export type UpdateTenantSettingsInput = z.infer<typeof updateTenantSettingsSchema>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type ExportDataInput = z.infer<typeof exportDataSchema>;