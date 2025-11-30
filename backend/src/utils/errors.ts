/**
 * Base API Error class
 */
export class ApiError extends Error {
  public statusCode: number;
  public code?: string;
  public details?: any;

  constructor(
    message: string,
    statusCode: number = 500,
    code?: string,
    details?: any
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;

    // Ensure the name of this error is the same as the class name
    Object.setPrototypeOf(this, new.target.prototype);

    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      statusCode: this.statusCode,
      code: this.code,
      details: this.details,
    };
  }
}

/**
 * 400 Bad Request Error
 */
export class BadRequestError extends ApiError {
  constructor(message: string = 'Bad Request', details?: any) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

/**
 * 401 Unauthorized Error
 */
export class UnauthorizedError extends ApiError {
  constructor(message: string = 'Unauthorized access', details?: any) {
    super(message, 401, 'UNAUTHORIZED', details);
  }
}

/**
 * 403 Forbidden Error
 */
export class ForbiddenError extends ApiError {
  constructor(message: string = 'Forbidden access', details?: any) {
    super(message, 403, 'FORBIDDEN', details);
  }
}

/**
 * 404 Not Found Error
 */
export class NotFoundError extends ApiError {
  constructor(message: string = 'Resource not found', details?: any) {
    super(message, 404, 'NOT_FOUND', details);
  }
}

/**
 * 409 Conflict Error
 */
export class ConflictError extends ApiError {
  constructor(message: string = 'Resource conflict', details?: any) {
    super(message, 409, 'CONFLICT', details);
  }
}

/**
 * 422 Validation Error
 */
export class ValidationError extends ApiError {
  public errors: Array<{ field: string; message: string }>;

  constructor(
    message: string = 'Validation failed',
    errors: Array<{ field: string; message: string }> = []
  ) {
    super(message, 422, 'VALIDATION_ERROR', { errors });
    this.errors = errors;
  }
}

/**
 * 429 Rate Limit Error
 */
export class RateLimitError extends ApiError {
  constructor(message: string = 'Rate limit exceeded', details?: any) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', details);
  }
}

/**
 * 500 Internal Server Error
 */
export class InternalServerError extends ApiError {
  constructor(message: string = 'Internal server error', details?: any) {
    super(message, 500, 'INTERNAL_SERVER_ERROR', details);
  }
}

/**
 * Shopify API specific errors
 */
export class ShopifyApiError extends ApiError {
  constructor(
    message: string,
    statusCode: number = 500,
    shopifyErrorCode?: string,
    details?: any
  ) {
    super(message, statusCode, `SHOPIFY_API_ERROR`, details);
    this.code = shopifyErrorCode ? `SHOPIFY_${shopifyErrorCode}` : 'SHOPIFY_API_ERROR';
  }
}

/**
 * Authentication specific errors
 */
export class AuthenticationError extends UnauthorizedError {
  constructor(message: string = 'Authentication failed') {
    super(message);
    this.code = 'AUTHENTICATION_FAILED';
  }
}

/**
 * JWT Token specific errors
 */
export class TokenExpiredError extends UnauthorizedError {
  constructor(message: string = 'Token has expired') {
    super(message);
    this.code = 'TOKEN_EXPIRED';
  }
}

export class InvalidTokenError extends UnauthorizedError {
  constructor(message: string = 'Invalid token provided') {
    super(message);
    this.code = 'INVALID_TOKEN';
  }
}

/**
 * Tenant specific errors
 */
export class TenantNotFoundError extends NotFoundError {
  constructor(message: string = 'Tenant not found') {
    super(message);
    this.code = 'TENANT_NOT_FOUND';
  }
}

export class TenantInactiveError extends ForbiddenError {
  constructor(message: string = 'Tenant is inactive') {
    super(message);
    this.code = 'TENANT_INACTIVE';
  }
}

/**
 * Database specific errors
 */
export class DatabaseError extends InternalServerError {
  constructor(message: string = 'Database operation failed', details?: any) {
    super(message, details);
    this.code = 'DATABASE_ERROR';
  }
}

/**
 * External service errors
 */
export class ExternalServiceError extends ApiError {
  constructor(
    serviceName: string,
    message: string = 'External service error',
    statusCode: number = 503,
    details?: any
  ) {
    super(message, statusCode, `${serviceName.toUpperCase()}_SERVICE_ERROR`, details);
  }
}

/**
 * Redis/Cache specific errors
 */
export class CacheError extends InternalServerError {
  constructor(message: string = 'Cache operation failed', details?: any) {
    super(message, details);
    this.code = 'CACHE_ERROR';
  }
}

/**
 * Background job errors
 */
export class JobError extends InternalServerError {
  constructor(jobName: string, message: string = 'Job processing failed', details?: any) {
    super(`${jobName}: ${message}`, details);
    this.code = 'JOB_ERROR';
  }
}

/**
 * File operation errors
 */
export class FileError extends ApiError {
  constructor(operation: string, message: string, details?: any) {
    super(`File ${operation}: ${message}`, 400, 'FILE_ERROR', details);
  }
}

/**
 * Webhook specific errors
 */
export class WebhookError extends BadRequestError {
  constructor(message: string = 'Webhook processing failed', details?: any) {
    super(message, details);
    this.code = 'WEBHOOK_ERROR';
  }
}

export class WebhookSignatureError extends UnauthorizedError {
  constructor(message: string = 'Invalid webhook signature') {
    super(message);
    this.code = 'WEBHOOK_SIGNATURE_INVALID';
  }
}

/**
 * Utility function to create error from unknown type
 */
export const createError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof Error) {
    return new InternalServerError(error.message);
  }

  if (typeof error === 'string') {
    return new InternalServerError(error);
  }

  return new InternalServerError('An unknown error occurred');
};

/**
 * Check if error is a specific type
 */
export const isApiError = (error: unknown): error is ApiError => {
  return error instanceof ApiError;
};

export const isValidationError = (error: unknown): error is ValidationError => {
  return error instanceof ValidationError;
};

export const isShopifyApiError = (error: unknown): error is ShopifyApiError => {
  return error instanceof ShopifyApiError;
};

/**
 * Format error for API response
 */
export const formatErrorResponse = (error: unknown) => {
  const apiError = createError(error);
  
  return {
    success: false,
    error: apiError.message,
    code: apiError.code,
    ...(process.env.NODE_ENV === 'development' && { 
      stack: apiError.stack,
      details: apiError.details 
    }),
  };
};