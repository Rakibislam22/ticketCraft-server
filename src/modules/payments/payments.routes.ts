import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { requireRole } from '../../middleware/require-role.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import { confirmPaymentController } from './payments.controller.ts';
import { confirmPaymentSchema } from './payments.schema.ts';

const paymentsRouter = Router();

paymentsRouter.post(
  '/confirm',
  verifyToken,
  requireRole('attendee'),
  validate({ body: confirmPaymentSchema }),
  asyncHandler(confirmPaymentController),
);

export { paymentsRouter };
