import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController as c } from './auth.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { env } from '../../config/env.js';
const router = Router();
const authLimit = (productionLimit: number) => rateLimit({
  windowMs: 15 * 60_000,
  limit: env.NODE_ENV === 'development' ? productionLimit * 6 : productionLimit,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many failed attempts. Wait a little before trying again.' } },
});
const registerLimit = authLimit(5);
const loginLimit = authLimit(10);
const refreshLimit = authLimit(30);
const verificationLimit = authLimit(5);
const resendLimit = authLimit(5);
const forgotLimit = authLimit(5);
const resetLimit = authLimit(5);
router.post('/register', registerLimit, c.register);
router.post('/login', loginLimit, c.login);
router.post('/logout', c.logout);
router.post('/logout-all', authenticate, c.logoutAll);
router.post('/refresh', refreshLimit, c.refresh);
router.post('/verify-email', verificationLimit, c.verifyEmail);
router.post('/resend-verification', resendLimit, c.resendVerification);
router.post('/forgot-password', forgotLimit, c.forgotPassword);
router.post('/reset-password', resetLimit, c.resetPassword);
router.post('/change-password', authenticate, c.changePassword);
router.get('/me', authenticate, c.me);
export default router;
