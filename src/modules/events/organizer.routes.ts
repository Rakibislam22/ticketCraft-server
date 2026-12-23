import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { requireRole } from '../../middleware/require-role.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import { listOrganizerEventsController } from './events.controller.ts';
import { listOrganizerEventsQuerySchema } from './events.schema.ts';

const organizerRouter = Router();

organizerRouter.use(verifyToken, requireRole('organizer'));

organizerRouter.get(
  '/events',
  validate({ query: listOrganizerEventsQuerySchema }),
  asyncHandler(listOrganizerEventsController),
);

export { organizerRouter };
