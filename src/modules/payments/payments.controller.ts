import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type { ConfirmPaymentInput } from './payments.schema.ts';
import { confirmStripePayment } from './payments.service.ts';

export async function confirmPaymentController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const { sessionId } = req.body as ConfirmPaymentInput;
  const result = await confirmStripePayment(req.user.id, sessionId);
  res.status(200).json(result);
}
