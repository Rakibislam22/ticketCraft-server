import 'dotenv/config';
import { z } from 'zod';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: isProduction
    ? z.string().min(1, 'MONGODB_URI is required in production')
    : z.string().optional().default(''),
  MONGODB_DB_NAME: z.string().min(1).default('ticketcraft'),
  CLIENT_URL: z
    .string()
    .url()
    .default('http://localhost:3000')
    .transform((v) => v.replace(/\/$/, '')),
  JWT_SECRET: isProduction
    ? z.string().min(32, 'JWT_SECRET must be at least 32 characters')
    : z
        .string()
        .min(32)
        .default('dev-jwt-secret-replace-before-production-use'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  BCRYPT_COST: z.coerce
    .number()
    .int()
    .min(4)
    .max(14)
    .default(isTest ? 4 : 12),
  STRIPE_SECRET_KEY: (isProduction
    ? z.string().min(1, 'STRIPE_SECRET_KEY is required in production')
    : z.string().default('sk_test_dev_placeholder')
  ).refine((val) => !val.startsWith('sk_live_'), {
    message: 'Live Stripe keys (sk_live_) are forbidden. Use sk_test_ only.',
  }),
  PAYMENT_CURRENCY: z.string().min(3).max(3).default('usd'),
  RESERVATION_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
  GOOGLE_CLIENT_ID: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
