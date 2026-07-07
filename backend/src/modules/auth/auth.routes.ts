// ============================================================
// AUTH MODULE
// ============================================================
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma';
import { config } from '../../config';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { authenticate, AuthRequest } from '../../middleware/auth';
import { success, error, created } from '../../utils/helpers';
import { body, validationResult } from 'express-validator';
import { logger } from '../../utils/logger';

const router = Router();

// ─── Validators ───────────────────────────────────────────
const loginValidators = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be 6+ chars'),
];

const registerValidators = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be 8+ chars'),
  body('name').trim().isLength({ min: 2 }).withMessage('Name is required'),
  body('role').isIn(['OWNER', 'ACCOUNTANT', 'SALES_MANAGER', 'EMPLOYEE']).optional(),
];

function validate(req: Request, res: Response): boolean {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    return false;
  }
  return true;
}

// ─── POST /auth/login ─────────────────────────────────────
router.post('/login', loginValidators, async (req: Request, res: Response) => {
  if (!validate(req, res)) return;

  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email, isActive: true, deletedAt: null },
      select: {
        id: true, email: true, password: true,
        name: true, role: true, avatar: true, isActive: true,
      },
    });

    if (!user) return error(res, 'Invalid email or password', 401);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN_FAILED',
          module: 'auth',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'],
        },
      });
      return error(res, 'Invalid email or password', 401);
    }

    const payload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date(), loginCount: { increment: 1 } },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        module: 'auth',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    const { password: _, ...userWithoutPassword } = user;

    return success(res, {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    }, 'Login successful');
  } catch (err) {
    logger.error('Login error:', err);
    return error(res, 'Login failed', 500);
  }
});

// ─── POST /auth/refresh ───────────────────────────────────
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return error(res, 'Refresh token required', 400);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken, isRevoked: false },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      return error(res, 'Invalid or expired refresh token', 401);
    }

    const payload = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId, isActive: true },
      select: { id: true, email: true, role: true, name: true },
    });

    if (!user) return error(res, 'User not found', 401);

    const newPayload = { userId: user.id, email: user.email, role: user.role };
    const newAccessToken = signAccessToken(newPayload);
    const newRefreshToken = signRefreshToken(newPayload);

    // Rotate refresh token
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { isRevoked: true },
    });

    await prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    return success(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch {
    return error(res, 'Token refresh failed', 401);
  }
});

// ─── POST /auth/logout ────────────────────────────────────
router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId: req.user!.userId },
        data: { isRevoked: true },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'LOGOUT',
        module: 'auth',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    return success(res, null, 'Logged out successfully');
  } catch {
    return error(res, 'Logout failed', 500);
  }
});

// ─── GET /auth/me ─────────────────────────────────────────
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true, email: true, name: true, role: true,
        phone: true, avatar: true, lastLogin: true,
        loginCount: true, createdAt: true,
      },
    });

    if (!user) return error(res, 'User not found', 404);
    return success(res, user);
  } catch {
    return error(res, 'Failed to fetch user', 500);
  }
});

// ─── POST /auth/change-password ───────────────────────────
router.post('/change-password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }),
], async (req: AuthRequest, res: Response) => {
  if (!validate(req, res)) return;

  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) return error(res, 'User not found', 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return error(res, 'Current password is incorrect', 400);

    const hashedPassword = await bcrypt.hash(newPassword, config.bcrypt.saltRounds);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    // Revoke all refresh tokens on password change
    await prisma.refreshToken.updateMany({
      where: { userId: user.id },
      data: { isRevoked: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'PASSWORD_CHANGED',
        module: 'auth',
        ipAddress: req.ip,
      },
    });

    return success(res, null, 'Password changed successfully');
  } catch {
    return error(res, 'Failed to change password', 500);
  }
});

// ─── POST /auth/register (Owner only) ────────────────────
router.post('/register', authenticate, registerValidators, async (req: AuthRequest, res: Response) => {
  if (!validate(req, res)) return;
  if (req.user?.role !== 'OWNER') return error(res, 'Only owner can create users', 403);

  try {
    const { email, password, name, role, phone } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return error(res, 'Email already in use', 409);

    const hashed = await bcrypt.hash(password, config.bcrypt.saltRounds);
    const user = await prisma.user.create({
      data: { email, password: hashed, name, role: role || 'EMPLOYEE', phone },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    return created(res, user, 'User created successfully');
  } catch {
    return error(res, 'Failed to create user', 500);
  }
});

export default router;
