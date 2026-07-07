import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { prisma } from '../config/prisma';
import { error } from '../utils/helpers';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    name: string;
  };
}

// ─── Verify JWT ───────────────────────────────────────────
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return error(res, 'Authentication required', 401);
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId, isActive: true, deletedAt: null },
      select: { id: true, email: true, role: true, name: true, isActive: true },
    });

    if (!user) return error(res, 'User not found or inactive', 401);

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Token expired', 401);
    }
    if (err.name === 'JsonWebTokenError') {
      return error(res, 'Invalid token', 401);
    }
    return error(res, 'Authentication failed', 401);
  }
}

// ─── Role Authorization ───────────────────────────────────
export function authorize(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return error(res, 'Authentication required', 401);
    if (!roles.includes(req.user.role)) {
      return error(res, 'Insufficient permissions', 403);
    }
    next();
  };
}

// Permission map per role
export const PERMISSIONS = {
  OWNER: ['*'],
  ACCOUNTANT: [
    'invoices:read', 'invoices:write',
    'payments:read', 'payments:write',
    'expenses:read', 'expenses:write',
    'accounting:read', 'accounting:write',
    'reports:read',
    'customers:read',
    'suppliers:read',
    'orders:read',
    'purchases:read', 'purchases:write',
  ],
  SALES_MANAGER: [
    'customers:read', 'customers:write',
    'orders:read', 'orders:write',
    'quotations:read', 'quotations:write',
    'invoices:read', 'invoices:write',
    'products:read',
    'inventory:read',
    'reports:read',
  ],
  EMPLOYEE: [
    'customers:read',
    'orders:read',
    'products:read',
    'inventory:read',
  ],
} as const;

export function can(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) return error(res, 'Authentication required', 401);

    const userPerms = PERMISSIONS[req.user.role as keyof typeof PERMISSIONS];
    if (!userPerms) return error(res, 'Invalid role', 403);

    if ((userPerms as readonly string[]).includes('*')) return next();
    if ((userPerms as readonly string[]).includes(permission)) return next();

    return error(res, 'Insufficient permissions', 403);
  };
}
