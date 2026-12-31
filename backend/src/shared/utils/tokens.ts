import { createHash, randomBytes } from 'node:crypto';
export const newOpaqueToken = (): string => randomBytes(32).toString('base64url');
export const digestToken = (token: string): string => createHash('sha256').update(token).digest('hex');
export const expiryDate = (days: number): Date => new Date(Date.now() + days * 86_400_000);
