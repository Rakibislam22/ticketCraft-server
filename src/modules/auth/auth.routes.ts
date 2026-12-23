import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { authRateLimiter } from '../../middleware/rate-limit.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import {
  googleAuthController,
  loginController,
  meController,
  registerController,
} from './auth.controller.ts';
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} from './auth.schema.ts';

const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  asyncHandler(registerController),
);

authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  asyncHandler(loginController),
);

authRouter.post(
  '/google',
  authRateLimiter,
  validate({ body: googleAuthSchema }),
  asyncHandler(googleAuthController),
);

authRouter.get('/me', verifyToken, asyncHandler(meController));

export { authRouter };
