import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.ts';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts. Try again in a few minutes.',
        details: {},
      },
    });
  },
});
