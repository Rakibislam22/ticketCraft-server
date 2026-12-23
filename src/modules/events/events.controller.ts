import type { Request, Response } from 'express';
import { AppError } from '../../lib/app-error.ts';
import type {
  CreateEventInput,
  ListEventsQuery,
  ListOrganizerEventsQuery,
  UpdateEventInput,
} from './events.schema.ts';
import {
  completeEvent,
  createEvent,
  deleteEvent,
  getEventById,
  listOrganizerEvents,
  listPublicEvents,
  updateEvent,
} from './events.service.ts';

export async function listEventsController(req: Request, res: Response) {
  const result = await listPublicEvents(
    req.query as unknown as ListEventsQuery,
  );
  res.status(200).json(result);
}

export async function getEventController(req: Request, res: Response) {
  const viewer = req.user
    ? { id: req.user.id, role: req.user.role }
    : undefined;
  const event = await getEventById(String(req.params.id), viewer);
  res.status(200).json(event);
}

export async function createEventController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const event = await createEvent(req.user.id, req.body as CreateEventInput);
  res.status(201).json(event);
}

export async function updateEventController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const event = await updateEvent(
    String(req.params.id),
    req.user.id,
    req.body as UpdateEventInput,
  );
  res.status(200).json(event);
}

export async function deleteEventController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  await deleteEvent(String(req.params.id), req.user.id, req.user.role);
  res.status(204).send();
}

export async function completeEventController(req: Request, res: Response) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const event = await completeEvent(String(req.params.id), req.user.id);
  res.status(200).json(event);
}

export async function listOrganizerEventsController(
  req: Request,
  res: Response,
) {
  if (!req.user) {
    throw new AppError('UNAUTHENTICATED', 401, 'Authentication required.');
  }
  const result = await listOrganizerEvents(
    req.user.id,
    req.query as unknown as ListOrganizerEventsQuery,
  );
  res.status(200).json(result);
}
