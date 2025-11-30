import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { config } from '@/config';
import { prisma } from '@/config/database';
import { 
  UnauthorizedError, 
  TokenExpiredError, 
  InvalidTokenError,
  TenantNotFoundError,
  TenantInactiveError 
} from '@/utils/errors';
import { AuthenticatedRequest, JwtTokenPayload } from '@/types';

/**
 * Extract token from Authorization header
 */
const extractToken = (authHeader: string | undefined): string | null => {
  if (!authHeader) return null;
  
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }
  
  return parts[1];
};

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req.headers.authorization);
    
    if (!token) {
      throw new UnauthorizedError('Access token is required');
    }

    // Verify JWT token
    let decoded: JwtTokenPayload;
    try {
      decoded = jwt.verify(token, config.jwt.secret) as JwtTokenPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredError();
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new InvalidTokenError();
      } else {
        throw new UnauthorizedError('Token verification failed');
      }
    }

    // Validate token payload structure
    if (!decoded.id || !decoded.email || !decoded.tenantId || !decoded.role) {
      throw new InvalidTokenError('Invalid token payload');
    }

    // Check if user still exists and is active
    const user = await prisma.user.findFirst({
      where: {
        id: decoded.id,
        email: decoded.email,
        isActive: true,
      },
      include: {
        tenant: {
          select: {
            id: true,
            isActive: true,
            shopifyDomain: true,
          }
        }
      }
    });

    if (!user) {
      throw new UnauthorizedError('User not found or inactive');
    }

    // Check if tenant exists and is active
    if (!user.tenant) {
      throw new TenantNotFoundError();
    }

    if (!user.tenant.isActive) {
      throw new TenantInactiveError();
    }

    // Add user info to request object
    req.user = {
      id: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role as "OWNER" | "ADMIN" | "USER",
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to check if user has required role
 */
export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new UnauthorizedError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to check if user is owner or admin
 */
export const requireAdmin = requireRole(['OWNER', 'ADMIN']);

/**
 * Middleware to check if user is owner
 */
export const requireOwner = requireRole(['OWNER']);

/**
 * Optional authentication middleware (doesn't throw error if no token)
 */
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req.headers.authorization);
    
    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, config.jwt.secret) as JwtTokenPayload;
    
    const user = await prisma.user.findFirst({
      where: {
        id: decoded.id,
        email: decoded.email,
        isActive: true,
      },
      include: {
        tenant: {
          select: {
            id: true,
            isActive: true,
            shopifyDomain: true,
          }
        }
      }
    });

    if (user && user.tenant && user.tenant.isActive) {
      req.user = {
        id: user.id,
        email: user.email,
        tenantId: user.tenantId,
        role: user.role as "OWNER" | "ADMIN" | "USER",
      };
    }

    next();
  } catch (error) {
    // For optional auth, we don't throw errors
    next();
  }
};

/**
 * Middleware to validate tenant access from URL parameters
 */
export const validateTenantAccess = (tenantParam: string = 'tenantId') => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const requestedTenantId = req.params[tenantParam] || req.query[tenantParam];
      
      if (requestedTenantId && requestedTenantId !== req.user.tenantId) {
        throw new UnauthorizedError('Access denied to this tenant');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware to check API key authentication (for future API access)
 */
export const authenticateApiKey = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    
    if (!apiKey) {
      throw new UnauthorizedError('API key is required');
    }

    // TODO: Implement API key validation logic
    // This would involve checking the API key against a database table
    // and setting req.user with appropriate permissions
    
    throw new UnauthorizedError('API key authentication not implemented yet');
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to handle refresh token validation
 */
export const authenticateRefreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    // Verify refresh token
    let decoded: JwtTokenPayload;
    try {
      decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as JwtTokenPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenExpiredError('Refresh token has expired');
      } else {
        throw new InvalidTokenError('Invalid refresh token');
      }
    }

    // Check if user still exists
    const user = await prisma.user.findFirst({
      where: {
        id: decoded.id,
        email: decoded.email,
        isActive: true,
      },
      include: {
        tenant: {
          select: {
            id: true,
            isActive: true,
            shopifyDomain: true,
          }
        }
      }
    });

    if (!user || !user.tenant || !user.tenant.isActive) {
      throw new UnauthorizedError('User or tenant not found or inactive');
    }

    // Add user to request for token generation
    req.body.user = user;
    
    next();
  } catch (error) {
    next(error);
  }
};