import { describe, expect, it } from 'vitest';
import { registerSchema } from './register.schema';

const validRegistration = {
  firstName: 'Abebe', lastName: 'Student', email: 'abebe@example.test', phoneNumber: '',
  accountType: 'STUDENT', password: 'StrongPassword9', confirmPassword: 'StrongPassword9', acceptedTerms: true,
} as const;

describe('registration form validation', () => {
  it('accepts a valid registration without a symbol when the remaining password rules are met', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });
  it('rejects weak passwords before making an API request', () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: 'short', confirmPassword: 'short' }).success).toBe(false);
  });
  it('requires accepted terms and matching passwords', () => {
    expect(registerSchema.safeParse({ ...validRegistration, acceptedTerms: false }).success).toBe(false);
    expect(registerSchema.safeParse({ ...validRegistration, confirmPassword: 'DifferentPassword9!' }).success).toBe(false);
  });
});
