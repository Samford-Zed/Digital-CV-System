import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().url(), PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'), FRONTEND_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32), JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_EXPIRY: z.string().default('15m'), REFRESH_TOKEN_EXPIRY: z.string().default('7d'),
  SMTP_HOST: z.string(), SMTP_PORT: z.coerce.number().int().default(1025), SMTP_USER: z.string().default(''),
  SMTP_PASSWORD: z.string().default(''), EMAIL_FROM: z.string().default('CrediCV <no-reply@localhost>'),
  EMAIL_VERIFICATION_REQUIRED: z.preprocess((value) => value ?? (process.env.NODE_ENV === 'production' ? 'true' : 'false'), z.enum(['true', 'false']).transform((value) => value === 'true')),
});
export const env = schema.parse(process.env);
