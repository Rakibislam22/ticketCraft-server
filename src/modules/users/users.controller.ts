import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type { UpdateMeInput } from './users.schema.ts';
import { updateCurrentUser } from './users.service.ts';

export async function updateMeController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const user = await updateCurrentUser(req.user.id, req.body as UpdateMeInput);
  res.status(200).json(user);
}
