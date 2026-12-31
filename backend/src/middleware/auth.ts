import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { RoleName } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../infrastructure/database/client.js';
import { AppError } from '../shared/errors/app-error.js';

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.header('authorization'); if (!header?.startsWith('Bearer ')) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
    const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'credicv-api', audience: 'credicv-web' });
    if (typeof payload === 'string' || typeof payload.sub !== 'string') throw new AppError(401, 'INVALID_TOKEN', 'The access token is invalid.');
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { roles: { include: { role: true } } } });
    if (!user) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
    if (user.accountStatus !== 'ACTIVE') throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is not active.');
    req.auth = { userId: user.id, roles: user.roles.map((item) => item.role.name) }; next();
  } catch (error) { next(error instanceof jwt.JsonWebTokenError ? new AppError(401, 'INVALID_TOKEN', 'The access token is invalid or expired.') : error); }
};
export function authorize(...roles: RoleName[]): RequestHandler { return (req, _res, next) => { if (!req.auth) return next(new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.')); if (!roles.some((role) => req.auth?.roles.includes(role))) return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to access this resource.')); next(); }; }
export const requireVerifiedEmail: RequestHandler = (req, _res, next) => {
  if (!req.auth) return next(new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'));
  if (!env.EMAIL_VERIFICATION_REQUIRED) return next();
  return prisma.user.findUnique({ where: { id: req.auth.userId }, select: { emailVerifiedAt: true } }).then((u) => u?.emailVerifiedAt ? next() : next(new AppError(403, 'EMAIL_UNVERIFIED', 'Verify your email to continue.'))).catch(next);
};
export const requireActiveAccount: RequestHandler = (req, _res, next) => req.auth ? next() : next(new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'));
