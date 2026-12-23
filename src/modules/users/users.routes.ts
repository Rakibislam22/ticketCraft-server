import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import { updateMeController } from './users.controller.ts';
import { updateMeSchema } from './users.schema.ts';

const usersRouter = Router();

usersRouter.patch(
  '/me',
  verifyToken,
  validate({ body: updateMeSchema }),
  asyncHandler(updateMeController),
);

export { usersRouter };
