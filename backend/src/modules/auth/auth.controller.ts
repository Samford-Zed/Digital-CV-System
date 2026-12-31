import type { Request, Response } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { env } from '../../config/env.js';
import { isAllowedFrontendOrigin } from '../../config/origins.js';
import { authService } from './auth.service.js';
import { changePasswordSchema, emailSchema, loginSchema, registerSchema, resetSchema, tokenSchema } from './auth.validation.js';

const cookieOptions = (maxAge?: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api/v1/auth', ...(maxAge === undefined ? {} : { maxAge }) });
function csrf(req: Request) { if (!isAllowedFrontendOrigin(req.header('origin'), env.FRONTEND_URL, env.NODE_ENV)) throw new AppError(403, 'CSRF_REJECTED', 'Request origin is not allowed.'); }
export const authController = {
  register: async (req: Request, res: Response) => { const user = await authService.register(registerSchema.parse(req.body)); res.status(201).json({ success: true, data: { user, emailVerificationRequired: env.EMAIL_VERIFICATION_REQUIRED }, requestId: req.requestId }); },
  login: async (req: Request, res: Response) => { const input = loginSchema.parse(req.body); const result = await authService.login(input.email, input.password); res.cookie('refreshToken', result.refreshToken, cookieOptions(7 * 86400000)); res.json({ success: true, data: { user: result.user, accessToken: result.accessToken }, requestId: req.requestId }); },
  logout: async (req: Request, res: Response) => { csrf(req); await authService.logout(req.cookies.refreshToken as string | undefined); res.clearCookie('refreshToken', cookieOptions()); res.json({ success: true, data: { message: 'Signed out.' }, requestId: req.requestId }); },
  logoutAll: async (req: Request, res: Response) => { if (!req.auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'); await authService.logoutAll(req.auth.userId); res.clearCookie('refreshToken', cookieOptions()); res.json({ success: true, data: { message: 'All sessions were signed out.' }, requestId: req.requestId }); },
  refresh: async (req: Request, res: Response) => { csrf(req); const token = req.cookies.refreshToken as string | undefined; if (!token) return res.status(204).end(); const result = await authService.refresh(token); res.cookie('refreshToken', result.refreshToken, cookieOptions(7 * 86400000)); res.json({ success: true, data: { user: result.user, accessToken: result.accessToken }, requestId: req.requestId }); },
  verifyEmail: async (req: Request, res: Response) => { await authService.verifyEmail(tokenSchema.parse(req.body).token); res.json({ success: true, data: { message: 'Email verified.' }, requestId: req.requestId }); },
  resendVerification: async (req: Request, res: Response) => { await authService.resendVerification(emailSchema.parse(req.body).email); res.json({ success: true, data: { message: 'If the account needs verification, an email has been sent.' }, requestId: req.requestId }); },
  forgotPassword: async (req: Request, res: Response) => { await authService.forgotPassword(emailSchema.parse(req.body).email); res.json({ success: true, data: { message: 'If the account exists, reset instructions have been sent.' }, requestId: req.requestId }); },
  resetPassword: async (req: Request, res: Response) => { const data = resetSchema.parse(req.body); await authService.resetPassword(data.token, data.password); res.json({ success: true, data: { message: 'Password reset. Sign in with your new password.' }, requestId: req.requestId }); },
  changePassword: async (req: Request, res: Response) => { if (!req.auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'); const d = changePasswordSchema.parse(req.body); await authService.changePassword(req.auth.userId, d.currentPassword, d.newPassword); res.json({ success: true, data: { message: 'Password changed.' }, requestId: req.requestId }); },
  me: async (req: Request, res: Response) => { if (!req.auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'); res.json({ success: true, data: { user: await authService.me(req.auth.userId) }, requestId: req.requestId }); },
};
