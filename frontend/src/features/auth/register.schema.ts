import { z } from 'zod';

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.').max(80),
  lastName: z.string().trim().min(1, 'Enter your last name.').max(80),
  email: z.email('Enter a valid email address.').max(320),
  phoneNumber: z.string().trim().max(32).optional(),
  accountType: z.enum(['STUDENT', 'RECRUITER']),
  password: z.string().min(12, 'Use at least 12 characters.')
    .regex(/[a-z]/, 'Add a lowercase letter.')
    .regex(/[A-Z]/, 'Add an uppercase letter.')
    .regex(/[0-9]/, 'Add a number.')
    .regex(/[^A-Za-z0-9]/, 'Add a symbol.'),
  confirmPassword: z.string(),
  acceptedTerms: z.boolean().refine(Boolean, 'Accept the terms to create an account.'),
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
