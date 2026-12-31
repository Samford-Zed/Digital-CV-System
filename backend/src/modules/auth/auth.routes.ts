import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController as c } from './auth.controller.js';
import { authenticate } from '../../middleware/auth.js';
const router = Router();
const authLimit = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } } });
router.post('/register', authLimit, c.register); router.post('/login', authLimit, c.login); router.post('/logout', c.logout); router.post('/logout-all', authenticate, c.logoutAll); router.post('/refresh', authLimit, c.refresh); router.post('/verify-email', authLimit, c.verifyEmail); router.post('/resend-verification', authLimit, c.resendVerification); router.post('/forgot-password', authLimit, c.forgotPassword); router.post('/reset-password', authLimit, c.resetPassword); router.post('/change-password', authenticate, c.changePassword); router.get('/me', authenticate, c.me);
export default router;
