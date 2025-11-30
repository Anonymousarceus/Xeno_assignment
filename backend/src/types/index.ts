import { Request } from 'express';
import { JwtPayload } from 'jsonwebtoken';

// Extend Express Request interface to include headers and other properties
export interface AuthenticatedUser {
  id: string;
  email: string;
  tenantId: string;
  role: 'OWNER' | 'ADMIN' | 'USER';
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface JwtTokenPayload extends JwtPayload {
  id: string;
  email: string;
  tenantId: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  shopifyDomain: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
  };
  tenant: {
    id: string;
    shopifyDomain: string;
    shopName: string;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// Shopify API types
export interface ShopifyCustomer {
  id: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  accepts_marketing: boolean;
  created_at: string;
  updated_at: string;
  orders_count: number;
  total_spent: string;
  last_order_id?: number;
  last_order_name?: string;
  tags: string;
  addresses?: ShopifyAddress[];
  default_address?: ShopifyAddress;
}

export interface ShopifyAddress {
  id?: number;
  first_name?: string;
  last_name?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  country?: string;
  zip?: string;
  phone?: string;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  created_at: string;
  handle?: string;
  updated_at: string;
  published_at?: string;
  template_suffix?: string;
  status: string;
  published_scope?: string;
  tags?: string;
  admin_graphql_api_id?: string;
  variants: ShopifyVariant[];
  options?: ShopifyOption[];
  images?: ShopifyImage[];
}

export interface ShopifyVariant {
  id: number;
  product_id: number;
  title: string;
  price: string;
  sku?: string;
  position: number;
  inventory_policy: string;
  compare_at_price?: string;
  fulfillment_service: string;
  inventory_management?: string;
  option1?: string;
  option2?: string;
  option3?: string;
  created_at: string;
  updated_at: string;
  taxable: boolean;
  barcode?: string;
  grams: number;
  image_id?: number;
  weight: number;
  weight_unit: string;
  inventory_item_id: number;
  inventory_quantity: number;
  old_inventory_quantity: number;
  requires_shipping: boolean;
}

export interface ShopifyOption {
  id: number;
  product_id: number;
  name: string;
  position: number;
  values: string[];
}

export interface ShopifyImage {
  id: number;
  product_id: number;
  position: number;
  created_at: string;
  updated_at: string;
  alt?: string;
  width: number;
  height: number;
  src: string;
  variant_ids: number[];
}

export interface ShopifyOrder {
  id: number;
  admin_graphql_api_id: string;
  app_id?: number;
  browser_ip?: string;
  buyer_accepts_marketing: boolean;
  cancel_reason?: string;
  cancelled_at?: string;
  cart_token?: string;
  checkout_id?: number;
  checkout_token?: string;
  client_details?: any;
  closed_at?: string;
  confirmed: boolean;
  contact_email?: string;
  created_at: string;
  currency: string;
  current_subtotal_price: string;
  current_subtotal_price_set: any;
  current_total_discounts: string;
  current_total_discounts_set: any;
  current_total_duties_set?: any;
  current_total_price: string;
  current_total_price_set: any;
  current_total_tax: string;
  current_total_tax_set: any;
  customer_locale?: string;
  device_id?: number;
  discount_codes: any[];
  email?: string;
  estimated_taxes: boolean;
  financial_status: string;
  fulfillment_status?: string;
  gateway?: string;
  landing_site?: string;
  landing_site_ref?: string;
  location_id?: number;
  name: string;
  note?: string;
  note_attributes: any[];
  number: number;
  order_number: number;
  order_status_url: string;
  original_total_duties_set?: any;
  payment_gateway_names: string[];
  phone?: string;
  presentment_currency: string;
  processed_at: string;
  processing_method?: string;
  reference?: string;
  referring_site?: string;
  source_identifier?: string;
  source_name: string;
  source_url?: string;
  subtotal_price: string;
  subtotal_price_set: any;
  tags: string;
  tax_lines: any[];
  taxes_included: boolean;
  test: boolean;
  token: string;
  total_discounts: string;
  total_discounts_set: any;
  total_line_items_price: string;
  total_line_items_price_set: any;
  total_outstanding: string;
  total_price: string;
  total_price_set: any;
  total_price_usd: string;
  total_shipping_price_set: any;
  total_tax: string;
  total_tax_set: any;
  total_tip_received: string;
  total_weight: number;
  updated_at: string;
  user_id?: number;
  billing_address?: ShopifyAddress;
  customer?: ShopifyCustomer;
  discount_applications: any[];
  fulfillments: any[];
  line_items: ShopifyLineItem[];
  payment_terms?: any;
  refunds: any[];
  shipping_address?: ShopifyAddress;
  shipping_lines: any[];
}

export interface ShopifyLineItem {
  id: number;
  admin_graphql_api_id: string;
  fulfillable_quantity: number;
  fulfillment_service: string;
  fulfillment_status?: string;
  gift_card: boolean;
  grams: number;
  name: string;
  origin_location?: any;
  price: string;
  price_set: any;
  product_exists: boolean;
  product_id?: number;
  properties: any[];
  quantity: number;
  requires_shipping: boolean;
  sku?: string;
  taxable: boolean;
  title: string;
  total_discount: string;
  total_discount_set: any;
  variant_id?: number;
  variant_inventory_management?: string;
  variant_title?: string;
  vendor?: string;
  tax_lines: any[];
  duties: any[];
  discount_allocations: any[];
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface DateRangeQuery {
  startDate?: string;
  endDate?: string;
}

// Dashboard and analytics types
export interface DashboardOverview {
  totalRevenue: number;
  revenueGrowth: number;
  totalOrders: number;
  ordersGrowth: number;
  totalCustomers: number;
  customersGrowth: number;
  averageOrderValue: number;
  aovGrowth: number;
  lastSyncAt?: string;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopCustomer {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  totalSpent: number;
  ordersCount: number;
  lastOrderAt?: string;
}

export interface OrderStatusBreakdown {
  status: string;
  count: number;
  percentage: number;
}

export interface TopProduct {
  id: string;
  title: string;
  vendor?: string;
  revenue: number;
  unitsSold: number;
}

// Sync and webhook types
export interface SyncJobData {
  tenantId: string;
  syncType: 'CUSTOMERS' | 'ORDERS' | 'PRODUCTS' | 'FULL_SYNC';
  options?: {
    sinceId?: string;
    limit?: number;
    createdAtMin?: string;
    updatedAtMin?: string;
  };
}

export interface WebhookPayload {
  topic: string;
  shop_domain: string;
  data: any;
  hmac_header: string;
}

// Error types
export interface ApiError extends Error {
  statusCode: number;
  code?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

// Utility types
export type SortOrder = 'asc' | 'desc';

export interface SortOptions {
  field: string;
  order: SortOrder;
}

export interface FilterOptions {
  status?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  search?: string;
}

// Tenant and store types
export interface TenantSettings {
  id: string;
  shopifyDomain: string;
  shopName: string;
  email?: string;
  currency: string;
  timezone: string;
  webhooksSetup: boolean;
  lastSyncAt?: string;
  isActive: boolean;
}