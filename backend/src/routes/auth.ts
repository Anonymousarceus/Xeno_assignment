import express from 'express';
import { Request, Response } from 'express';
import { AuthService } from '@/services/authService';
import { prisma } from '@/config/database';
import { 
  authenticateToken, 
  authenticateRefreshToken 
} from '@/middleware/auth';
import { 
  validateBody,
  normalizeEmail,
  sanitizeInput 
} from '@/middleware/validation';
import { authLimiter } from '@/middleware/rateLimiter';
import { 
  loginSchema,
  registerSchema,
  refreshTokenSchema,
  changePasswordSchema 
} from '@/validators';
import { asyncHandler } from '@/middleware/errorHandler';
import { logInfo } from '@/config/logger';

const router = express.Router();
const authService = new AuthService();

// Apply rate limiting to auth routes
router.use(authLimiter);

// Apply input sanitization to all routes
router.use(sanitizeInput);
router.use(normalizeEmail);

/**
 * Register a new user and tenant
 * POST /api/v1/auth/register
 */
router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);

    logInfo('User registered successfully', {
      userId: result.user.id,
      email: result.user.email,
      tenantId: result.tenant.id,
      shopifyDomain: result.tenant.shopifyDomain,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: result,
    });
  })
);

/**
 * Login user
 * POST /api/v1/auth/login
 */
router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);

    logInfo('User logged in successfully', {
      userId: result.user.id,
      email: result.user.email,
      tenantId: result.tenant.id,
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  })
);

/**
 * Refresh access token
 * POST /api/v1/auth/refresh
 */
router.post(
  '/refresh',
  validateBody(refreshTokenSchema),
  authenticateRefreshToken,
  asyncHandler(async (req: Request, res: Response) => {
    const tokens = await authService.refreshToken(req.body.refreshToken);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: { tokens },
    });
  })
);

/**
 * Change password
 * POST /api/v1/auth/change-password
 */
router.post(
  '/change-password',
  authenticateToken,
  validateBody(changePasswordSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    const userId = (req as any).user.id;

    await authService.changePassword(userId, currentPassword, newPassword);

    logInfo('Password changed successfully', {
      userId,
    });

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  })
);

/**
 * Get current user profile
 * GET /api/v1/auth/profile
 */
router.get(
  '/profile',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const profile = await authService.getUserProfile(userId);

    res.json({
      success: true,
      data: profile,
    });
  })
);

/**
 * Update user profile
 * PUT /api/v1/auth/profile
 */
router.put(
  '/profile',
  authenticateToken,
  // We'll add validation schema later
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const updates = req.body;

    const profile = await authService.updateUserProfile(userId, updates);

    logInfo('Profile updated successfully', {
      userId,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: profile,
    });
  })
);

/**
 * Logout (client-side token removal)
 * POST /api/v1/auth/logout
 */
router.post(
  '/logout',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    logInfo('User logged out', {
      userId,
    });

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  })
);

/**
 * Validate password strength
 * POST /api/v1/auth/validate-password
 */
router.post(
  '/validate-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { password } = req.body;

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password is required',
      });
    }

    const validation = AuthService.validatePassword(password);

    res.json({
      success: true,
      data: validation,
    });
  })
);

/**
 * Check if email is available
 * POST /api/v1/auth/check-email
 */
router.post(
  '/check-email',
  asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Email is required',
      });
    }

    // Check if email exists in database
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });

    res.json({
      success: true,
      data: {
        available: !existingUser,
      },
    });
  })
);

export default router;