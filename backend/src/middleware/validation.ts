import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '@/utils/errors';

/**
 * Middleware to validate request body using Zod schema
 */
export const validateBody = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validatedData = schema.parse(req.body);
      req.body = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        next(new ValidationError('Request validation failed', validationErrors));
      } else {
        next(error);
      }
    }
  };
};

/**
 * Middleware to validate query parameters using Zod schema
 */
export const validateQuery = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validatedData = schema.parse(req.query);
      req.query = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        next(new ValidationError('Query validation failed', validationErrors));
      } else {
        next(error);
      }
    }
  };
};

/**
 * Middleware to validate URL parameters using Zod schema
 */
export const validateParams = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validatedData = schema.parse(req.params);
      req.params = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        next(new ValidationError('Parameter validation failed', validationErrors));
      } else {
        next(error);
      }
    }
  };
};

/**
 * Middleware to validate request headers using Zod schema
 */
export const validateHeaders = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validatedData = schema.parse(req.headers);
      req.headers = validatedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        next(new ValidationError('Header validation failed', validationErrors));
      } else {
        next(error);
      }
    }
  };
};

/**
 * Middleware to validate file uploads
 */
export const validateFile = (options: {
  required?: boolean;
  maxSize?: number;
  allowedTypes?: string[];
  allowedExtensions?: string[];
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const file = (req as any).file;
      const {
        required = false,
        maxSize = 10 * 1024 * 1024, // 10MB default
        allowedTypes = ['image/jpeg', 'image/png', 'image/webp'],
        allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'],
      } = options;

      if (required && !file) {
        throw new ValidationError('File is required');
      }

      if (!file) {
        return next();
      }

      // Check file size
      if (file.size > maxSize) {
        throw new ValidationError(`File size must be less than ${maxSize / (1024 * 1024)}MB`);
      }

      // Check mime type
      if (!allowedTypes.includes(file.mimetype)) {
        throw new ValidationError(`File type ${file.mimetype} is not allowed`);
      }

      // Check file extension
      const extension = '.' + file.originalname.split('.').pop()?.toLowerCase();
      if (!allowedExtensions.includes(extension)) {
        throw new ValidationError(`File extension ${extension} is not allowed`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Sanitize input data
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  const sanitizeString = (value: any): any => {
    if (typeof value === 'string') {
      // Remove HTML tags and trim whitespace
      return value.replace(/<[^>]*>/g, '').trim();
    }
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        return value.map(sanitizeString);
      } else {
        const sanitized: Record<string, any> = {};
        for (const [key, val] of Object.entries(value)) {
          sanitized[key] = sanitizeString(val);
        }
        return sanitized;
      }
    }
    return value;
  };

  if (req.body) {
    req.body = sanitizeString(req.body);
  }

  if (req.query) {
    req.query = sanitizeString(req.query);
  }

  if (req.params) {
    req.params = sanitizeString(req.params);
  }

  next();
};

/**
 * Normalize email addresses
 */
export const normalizeEmail = (req: Request, res: Response, next: NextFunction): void => {
  const normalizeEmailField = (obj: Record<string, any>, field: string): void => {
    if (obj[field] && typeof obj[field] === 'string') {
      obj[field] = obj[field].toLowerCase().trim();
    }
  };

  if (req.body) {
    normalizeEmailField(req.body, 'email');
    normalizeEmailField(req.body, 'emailAddress');
  }

  if (req.query) {
    normalizeEmailField(req.query as Record<string, any>, 'email');
    normalizeEmailField(req.query as Record<string, any>, 'emailAddress');
  }

  next();
};

/**
 * Convert string booleans to actual booleans
 */
export const parseBooleans = (req: Request, res: Response, next: NextFunction): void => {
  const parseBoolean = (value: any): any => {
    if (typeof value === 'string') {
      if (value.toLowerCase() === 'true') return true;
      if (value.toLowerCase() === 'false') return false;
      if (value === '1') return true;
      if (value === '0') return false;
    }
    return value;
  };

  const parseObject = (obj: Record<string, any>): Record<string, any> => {
    const parsed: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        parsed[key] = parseObject(value);
      } else {
        parsed[key] = parseBoolean(value);
      }
    }
    return parsed;
  };

  if (req.query) {
    req.query = parseObject(req.query as Record<string, any>);
  }

  if (req.body) {
    req.body = parseObject(req.body);
  }

  next();
};

/**
 * Validate Content-Type header
 */
export const validateContentType = (allowedTypes: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentType = req.get('Content-Type') || '';
    const baseContentType = contentType.split(';')[0];

    if (!allowedTypes.includes(baseContentType)) {
      throw new ValidationError(
        `Content-Type ${baseContentType} is not allowed. Allowed types: ${allowedTypes.join(', ')}`
      );
    }

    next();
  };
};

/**
 * Ensure JSON content type for POST/PUT/PATCH requests
 */
export const ensureJsonContentType = (req: Request, res: Response, next: NextFunction): void => {
  const method = req.method.toUpperCase();
  
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    const contentType = req.get('Content-Type') || '';
    
    if (!contentType.includes('application/json')) {
      throw new ValidationError('Content-Type must be application/json');
    }
  }
  
  next();
};