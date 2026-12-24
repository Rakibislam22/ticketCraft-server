import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.ts';
import { optionalAuth } from '../../middleware/optional-auth.ts';
import { requireRole } from '../../middleware/require-role.ts';
import { validate } from '../../middleware/validate.ts';
import { verifyToken } from '../../middleware/verify-token.ts';
import {
  completeEventController,
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  streamEventSeatsController,
  updateEventController,
} from './events.controller.ts';
import {
  createEventSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './events.schema.ts';

const eventsRouter = Router();

eventsRouter.get(
  '/',
  validate({ query: listEventsQuerySchema }),
  asyncHandler(listEventsController),
);

eventsRouter.get('/:id/stream', asyncHandler(streamEventSeatsController));

eventsRouter.get('/:id', optionalAuth, asyncHandler(getEventController));

eventsRouter.post(
  '/',
  verifyToken,
  requireRole('organizer'),
  validate({ body: createEventSchema }),
  asyncHandler(createEventController),
);

eventsRouter.patch(
  '/:id',
  verifyToken,
  requireRole('organizer'),
  validate({ body: updateEventSchema }),
  asyncHandler(updateEventController),
);

eventsRouter.delete(
  '/:id',
  verifyToken,
  requireRole('organizer', 'admin'),
  asyncHandler(deleteEventController),
);

eventsRouter.patch(
  '/:id/complete',
  verifyToken,
  requireRole('organizer'),
  asyncHandler(completeEventController),
);

export { eventsRouter };
