import { prisma } from '../../infrastructure/database/client.js';
export const auditRepository = { create: (data: { actorId?: string; action: string; entityType?: string; entityId?: string; ipAddress?: string; userAgent?: string }) => prisma.auditLog.create({ data }) };
