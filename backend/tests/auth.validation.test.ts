import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, resetSchema } from '../src/modules/auth/auth.validation.js';

const valid = { firstName: 'Ada', lastName: 'Student', email: 'ada@example.test', accountType: 'STUDENT', password: 'StrongPassword9!', acceptedTerms: true };
describe('authentication request validation', () => {
  it('accepts public student and recruiter registration', () => { expect(registerSchema.safeParse(valid).success).toBe(true); expect(registerSchema.safeParse({ ...valid, accountType: 'RECRUITER' }).success).toBe(true); });
  it('rejects privileged role escalation and unaccepted terms', () => { expect(registerSchema.safeParse({ ...valid, accountType: 'ADMIN' }).success).toBe(false); expect(registerSchema.safeParse({ ...valid, acceptedTerms: false }).success).toBe(false); });
  it('rejects weak registration and reset passwords', () => { expect(registerSchema.safeParse({ ...valid, password: 'short' }).success).toBe(false); expect(resetSchema.safeParse({ token: 'x'.repeat(32), password: 'weak' }).success).toBe(false); });
  it('requires a valid email and non-empty login password', () => { expect(loginSchema.safeParse({ email: 'bad', password: 'a' }).success).toBe(false); });
});
