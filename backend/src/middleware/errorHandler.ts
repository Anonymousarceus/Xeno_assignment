import { Request, Response, NextFunction } from 'express';
import { ApiError, formatErrorResponse } from '@/utils/errors';
import { logError } from '@/config/logger';
import { config } from '@/config';

/**
 * Global error handling middleware
 * This should be the last middleware in your app
 */
export const errorHandler = (
  error: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log the error
  logError('Unhandled error', error);

  // If response is already sent, delegate to default Express error handler
  if (res.headersSent) {
    return next(error);
  }

  // Handle different types of errors
  if (error instanceof ApiError) {
    res.status(error.statusCode).json(formatErrorResponse(error));
    return;
  }

  // Handle specific Node.js/Express errors
  if (error.name === 'CastError') {
    res.status(400).json({
      success: false,
      error: 'Invalid ID format',
      code: 'INVALID_ID',
    });
    return;
  }

  if (error.name === 'ValidationError') {
    res.status(422).json({
      success: false,
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: error.message,
    });
    return;
  }

  // Handle Prisma errors
  if (error.name === 'PrismaClientKnownRequestError') {
    handlePrismaError(error as any, res);
    return;
  }

  if (error.name === 'PrismaClientUnknownRequestError') {
    res.status(500).json({
      success: false,
      error: 'Database error occurred',
      code: 'DATABASE_ERROR',
    });
    return;
  }

  if (error.name === 'PrismaClientValidationError') {
    res.status(400).json({
      success: false,
      error: 'Invalid database query',
      code: 'DATABASE_VALIDATION_ERROR',
    });
    return;
  }

  // Handle JWT errors (in case they weren't caught by auth middleware)
  if (error.name === 'JsonWebTokenError') {
    res.status(401).json({
      success: false,
      error: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
    return;
  }

  if (error.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      error: 'Token expired',
      code: 'TOKEN_EXPIRED',
    });
    return;
  }

  // Handle multer errors (file upload)
  if (error.name === 'MulterError') {
    handleMulterError(error as any, res);
    return;
  }

  // Handle SyntaxError (malformed JSON)
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      success: false,
      error: 'Invalid JSON format',
      code: 'INVALID_JSON',
    });
    return;
  }

  // Default internal server error
  res.status(500).json({
    success: false,
    error: config.nodeEnv === 'production' 
      ? 'Internal server error' 
      : error.message,
    code: 'INTERNAL_SERVER_ERROR',
    ...(config.nodeEnv === 'development' && { 
      stack: error.stack 
    }),
  });
};

/**
 * Handle Prisma-specific errors
 */
const handlePrismaError = (error: any, res: Response): void => {
  const { code, meta } = error;

  switch (code) {
    case 'P2002':
      // Unique constraint violation
      const field = meta?.target?.[0] || 'field';
      res.status(409).json({
        success: false,
        error: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
        code: 'DUPLICATE_ENTRY',
        field,
      });
      break;

    case 'P2025':
      // Record not found
      res.status(404).json({
        success: false,
        error: 'Record not found',
        code: 'RECORD_NOT_FOUND',
      });
      break;

    case 'P2003':
      // Foreign key constraint violation
      res.status(400).json({
        success: false,
        error: 'Invalid reference to related record',
        code: 'FOREIGN_KEY_VIOLATION',
      });
      break;

    case 'P2014':
      // Required relation violation
      res.status(400).json({
        success: false,
        error: 'Required relation is missing',
        code: 'REQUIRED_RELATION_VIOLATION',
      });
      break;

    default:
      res.status(500).json({
        success: false,
        error: 'Database operation failed',
        code: 'DATABASE_ERROR',
      });
  }
};

/**
 * Handle Multer-specific errors (file upload)
 */
const handleMulterError = (error: any, res: Response): void => {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      res.status(413).json({
        success: false,
        error: 'File too large',
        code: 'FILE_TOO_LARGE',
        maxSize: error.limit,
      });
      break;

    case 'LIMIT_FILE_COUNT':
      res.status(400).json({
        success: false,
        error: 'Too many files',
        code: 'TOO_MANY_FILES',
        maxCount: error.limit,
      });
      break;

    case 'LIMIT_UNEXPECTED_FILE':
      res.status(400).json({
        success: false,
        error: 'Unexpected file field',
        code: 'UNEXPECTED_FILE',
        field: error.field,
      });
      break;

    default:
      res.status(400).json({
        success: false,
        error: 'File upload error',
        code: 'FILE_UPLOAD_ERROR',
      });
  }
};

/**
 * 404 Not Found handler for routes
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
    code: 'ROUTE_NOT_FOUND',
  });
};

/**
 * Async error wrapper to catch async function errors
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Error logging middleware (use before error handler)
 */
export const logErrors = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log request details with error
  logError('Request error', {
    error: error.message,
    stack: error.stack,
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.body,
    query: req.query,
    params: req.params,
    userId: (req as any).user?.id,
    tenantId: (req as any).user?.tenantId,
  });

  next(error);
};