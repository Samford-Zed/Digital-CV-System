import { prisma } from '../../infrastructure/database/client.js';
export const authRepository = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } } }),
  findById: (id: string) => prisma.user.findUnique({ where: { id }, include: { roles: { include: { role: true } } } }),
};
