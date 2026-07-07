import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { prisma } from '../config/prisma';

export function auditLog(module: string, action: string, entityType?: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      if (req.user && res.statusCode < 400) {
        const entityId = body?.data?.id || req.params.id;

        prisma.auditLog.create({
          data: {
            userId: req.user.userId,
            action,
            module,
            entityId,
            entityType,
            newData: ['POST', 'PUT', 'PATCH'].includes(req.method) ? req.body : undefined,
            ipAddress: req.ip || req.socket.remoteAddress,
            userAgent: req.headers['user-agent'],
          },
        }).catch(() => {}); // Non-blocking
      }

      return originalJson(body);
    };

    next();
  };
}
