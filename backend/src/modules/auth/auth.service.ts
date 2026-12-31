import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { AccountStatus, RoleName } from '@prisma/client';
import { env } from '../../config/env.js';
import { prisma } from '../../infrastructure/database/client.js';
import { sendActionEmail } from '../../infrastructure/email/mailer.js';
import { AppError } from '../../shared/errors/app-error.js';
import { digestToken, expiryDate, newOpaqueToken } from '../../shared/utils/tokens.js';
import { authRepository } from './auth.repository.js';
import type { RegisterInput } from './auth.validation.js';

const safeUser = (u: NonNullable<Awaited<ReturnType<typeof authRepository.findById>>>) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email, phoneNumber: u.phoneNumber, profileImage: u.profileImage, emailVerifiedAt: u.emailVerifiedAt, accountStatus: u.accountStatus, roles: u.roles.map((r) => r.role.name) });
const issueAccess = (userId: string, roles: RoleName[]) => jwt.sign({ roles }, env.JWT_ACCESS_SECRET, { subject: userId, issuer: 'credicv-api', audience: 'credicv-web', algorithm: 'HS256', expiresIn: env.ACCESS_TOKEN_EXPIRY as Exclude<jwt.SignOptions['expiresIn'], undefined> });
const verifyRefresh = (token: string) => { try { return jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'], issuer: 'credicv-api', audience: 'credicv-refresh' }) as jwt.JwtPayload; } catch { throw new AppError(401, 'INVALID_REFRESH', 'The refresh session is invalid or expired.'); } };
const makeRefresh = (userId: string, familyId: string) => {
  const token = jwt.sign({ familyId, jti: randomUUID() }, env.JWT_REFRESH_SECRET, { subject: userId, issuer: 'credicv-api', audience: 'credicv-refresh', algorithm: 'HS256', expiresIn: env.REFRESH_TOKEN_EXPIRY as Exclude<jwt.SignOptions['expiresIn'], undefined> });
  const decoded = jwt.decode(token) as jwt.JwtPayload;
  return { token, digest: digestToken(token), expiresAt: new Date((decoded.exp ?? 0) * 1000), familyId };
};
export const authService = {
  async register(input: RegisterInput) {
    const email = input.email.trim().toLowerCase();
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const role = await prisma.role.findUniqueOrThrow({ where: { name: input.accountType } });
    const user = await prisma.user.create({ data: { firstName: input.firstName, lastName: input.lastName, email, passwordHash, ...(input.phoneNumber ? { phoneNumber: input.phoneNumber } : {}), accountStatus: env.EMAIL_VERIFICATION_REQUIRED ? AccountStatus.PENDING : AccountStatus.ACTIVE, roles: { create: { roleId: role.id } } }, include: { roles: { include: { role: true } } } });
    if (env.EMAIL_VERIFICATION_REQUIRED) {
      const token = newOpaqueToken();
      await prisma.emailVerificationToken.create({ data: { userId: user.id, digest: digestToken(token), expiresAt: expiryDate(1) } });
      await sendActionEmail(user.email, 'Verify your CrediCV email', `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`);
    }
    return safeUser(user);
  },
  async login(emailInput: string, password: string) {
    const user = await authRepository.findByEmail(emailInput.trim().toLowerCase());
    if (!user || !(await argon2.verify(user.passwordHash, password))) { await prisma.auditLog.create({ data: { action: 'AUTH_LOGIN_FAILED' } }); throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'); }
    const accountStatus = user.accountStatus === 'PENDING' && !env.EMAIL_VERIFICATION_REQUIRED ? 'ACTIVE' : user.accountStatus;
    if (accountStatus !== 'ACTIVE' || (env.EMAIL_VERIFICATION_REQUIRED && !user.emailVerifiedAt)) throw new AppError(403, 'ACCOUNT_INACTIVE', 'Verify your email before signing in.');
    if (user.accountStatus !== accountStatus) await prisma.user.update({ where: { id: user.id }, data: { accountStatus } });
    const activeUser = accountStatus === user.accountStatus ? user : { ...user, accountStatus };
    const familyId = randomUUID(); const session = makeRefresh(user.id, familyId);
    await prisma.$transaction([prisma.refreshSession.create({ data: { userId: user.id, tokenDigest: session.digest, familyId, expiresAt: session.expiresAt } }), prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }), prisma.auditLog.create({ data: { actorId: user.id, action: 'AUTH_LOGIN' } })]);
    return { user: safeUser(activeUser), accessToken: issueAccess(user.id, user.roles.map((r) => r.role.name)), refreshToken: session.token };
  },
  async refresh(token: string) {
    const payload = verifyRefresh(token); if (!payload.sub || !payload.familyId) throw new AppError(401, 'INVALID_REFRESH', 'The refresh session is invalid or expired.');
    const digest = digestToken(token); const row = await prisma.refreshSession.findUnique({ where: { tokenDigest: digest } });
    if (!row || row.userId !== payload.sub) throw new AppError(401, 'INVALID_REFRESH', 'The refresh session is invalid or expired.');
    if (row.revokedAt) { await prisma.$transaction([prisma.refreshSession.updateMany({ where: { familyId: row.familyId, revokedAt: null }, data: { revokedAt: new Date() } }), prisma.auditLog.create({ data: { actorId: row.userId, action: 'AUTH_REFRESH_REUSE', entityType: 'RefreshSession', entityId: row.familyId } })]); throw new AppError(401, 'REFRESH_REUSE', 'Refresh token reuse detected. Sign in again.'); }
    if (row.expiresAt <= new Date()) throw new AppError(401, 'INVALID_REFRESH', 'The refresh session is invalid or expired.');
    const user = await authRepository.findById(row.userId);
    if (!user || user.accountStatus !== 'ACTIVE' || (env.EMAIL_VERIFICATION_REQUIRED && !user.emailVerifiedAt)) throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is not active.');
    const next = makeRefresh(user.id, row.familyId);
    try { await prisma.$transaction(async (tx) => { const result = await tx.refreshSession.updateMany({ where: { id: row.id, revokedAt: null }, data: { revokedAt: new Date() } }); if (result.count !== 1) throw new AppError(401, 'REFRESH_REUSE', 'Refresh token reuse detected. Sign in again.'); const created = await tx.refreshSession.create({ data: { userId: user.id, tokenDigest: next.digest, familyId: next.familyId, expiresAt: next.expiresAt } }); await tx.refreshSession.update({ where: { id: row.id }, data: { replacedById: created.id } }); }); } catch (error) { if (error instanceof AppError && error.code === 'REFRESH_REUSE') await prisma.$transaction([prisma.refreshSession.updateMany({ where: { familyId: row.familyId, revokedAt: null }, data: { revokedAt: new Date() } }), prisma.auditLog.create({ data: { actorId: row.userId, action: 'AUTH_REFRESH_REUSE', entityType: 'RefreshSession', entityId: row.familyId } })]); throw error; }
    return { user: safeUser(user), accessToken: issueAccess(user.id, user.roles.map((r) => r.role.name)), refreshToken: next.token };
  },
  async logout(token?: string) { if (!token) return; const digest = digestToken(token); await prisma.$transaction([prisma.refreshSession.updateMany({ where: { tokenDigest: digest, revokedAt: null }, data: { revokedAt: new Date() } }), prisma.auditLog.create({ data: { action: 'AUTH_LOGOUT' } })]); },
  async logoutAll(userId: string) { await prisma.$transaction([prisma.refreshSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }), prisma.auditLog.create({ data: { actorId: userId, action: 'AUTH_LOGOUT_ALL' } })]); },
  async me(userId: string) { const user = await authRepository.findById(userId); if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.'); return safeUser(user); },
  async verifyEmail(token: string) { const digest = digestToken(token); const now = new Date(); await prisma.$transaction(async (tx) => { const record = await tx.emailVerificationToken.findUnique({ where: { digest } }); if (!record || record.usedAt || record.expiresAt <= now) throw new AppError(400, 'INVALID_TOKEN', 'This verification link is invalid or expired.'); const claimed = await tx.emailVerificationToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } }); if (claimed.count !== 1) throw new AppError(400, 'INVALID_TOKEN', 'This verification link is invalid or expired.'); await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: now, accountStatus: 'ACTIVE' } }); await tx.auditLog.create({ data: { actorId: record.userId, action: 'EMAIL_VERIFIED' } }); }); },
  async resendVerification(emailInput: string) { const user = await prisma.user.findUnique({ where: { email: emailInput.trim().toLowerCase() } }); if (!user || user.emailVerifiedAt) return; const token = newOpaqueToken(); await prisma.emailVerificationToken.create({ data: { userId: user.id, digest: digestToken(token), expiresAt: expiryDate(1) } }); await sendActionEmail(user.email, 'Verify your CrediCV email', `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`); },
  async forgotPassword(emailInput: string) { const user = await prisma.user.findUnique({ where: { email: emailInput.trim().toLowerCase() } }); if (!user) return; const token = newOpaqueToken(); await prisma.passwordResetToken.create({ data: { userId: user.id, digest: digestToken(token), expiresAt: expiryDate(1 / 24) } }); await sendActionEmail(user.email, 'Reset your CrediCV password', `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`); },
  async resetPassword(token: string, password: string) { const digest = digestToken(token); const hash = await argon2.hash(password, { type: argon2.argon2id }); const now = new Date(); await prisma.$transaction(async (tx) => { const record = await tx.passwordResetToken.findUnique({ where: { digest } }); if (!record || record.usedAt || record.expiresAt <= now) throw new AppError(400, 'INVALID_TOKEN', 'This password reset link is invalid or expired.'); const claimed = await tx.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } }); if (claimed.count !== 1) throw new AppError(400, 'INVALID_TOKEN', 'This password reset link is invalid or expired.'); await tx.user.update({ where: { id: record.userId }, data: { passwordHash: hash } }); await tx.refreshSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: now } }); await tx.auditLog.create({ data: { actorId: record.userId, action: 'PASSWORD_RESET' } }); }); },
  async changePassword(userId: string, current: string, next: string) { const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } }); if (!(await argon2.verify(user.passwordHash, current))) throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect.'); const hash = await argon2.hash(next, { type: argon2.argon2id }); await prisma.$transaction([prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } }), prisma.refreshSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }), prisma.auditLog.create({ data: { actorId: userId, action: 'PASSWORD_CHANGED' } })]); },
};
