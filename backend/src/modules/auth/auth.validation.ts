import { z } from 'zod';
const password = z.string().min(12).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/);
export const registerSchema = z.object({ firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), email: z.email().max(320), phoneNumber: z.string().trim().max(32).optional(), accountType: z.enum(['STUDENT', 'RECRUITER']), password, acceptedTerms: z.literal(true) });
export const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(128) });
export const tokenSchema = z.object({ token: z.string().min(20).max(256) });
export const emailSchema = z.object({ email: z.email() });
export const resetSchema = z.object({ token: z.string().min(20).max(256), password });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export type RegisterInput = z.infer<typeof registerSchema>;
