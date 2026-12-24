import mongoose from 'mongoose';
import { env } from '../../config/env.ts';
import { AppError } from '../../lib/app-error.ts';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination.ts';
import { escapeRegex } from '../../lib/regex.ts';
import { emitSeatUpdate } from '../../lib/seat-events.ts';
import { EventModel } from '../../models/event.model.ts';
import { OrderModel } from '../../models/order.model.ts';
import type { UserRole } from '../../models/user.model.ts';
import type {
  CreateEventInput,
  ListEventsQuery,
  ListOrganizerEventsQuery,
  UpdateEventInput,
} from './events.schema.ts';

function resolveSort(sort: string): Record<string, 1 | -1> {
  switch (sort) {
    case 'date_desc':
      return { startsAt: -1 };
    case 'price_asc':
      return { priceMinor: 1, startsAt: 1 };
    case 'price_desc':
      return { priceMinor: -1, startsAt: 1 };
    case 'newest':
      return { createdAt: -1 };
    case 'date_asc':
    default:
      return { startsAt: 1 };
  }
}

export async function listPublicEvents(query: ListEventsQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit, 50);

  const filter: Record<string, unknown> = {
    status: 'approved',
    startsAt: { $gt: new Date() },
  };

  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: pattern }, { venue: pattern }, { city: pattern }];
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.city) {
    filter.city = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (query.minPrice !== undefined) priceFilter.$gte = query.minPrice;
    if (query.maxPrice !== undefined) priceFilter.$lte = query.maxPrice;
    filter.priceMinor = priceFilter;
  }

  if (query.from || query.to) {
    const dateFilter: Record<string, Date> = {
      $gt: new Date(),
    };
    if (query.from) {
      const fromDate = new Date(query.from);
      if (fromDate > dateFilter.$gt) {
        dateFilter.$gte = fromDate;
        delete dateFilter.$gt;
      }
    }
    if (query.to) {
      dateFilter.$lte = new Date(query.to);
    }
    filter.startsAt = dateFilter;
  }

  if (query.availableOnly) {
    filter.availableSeats = { $gt: 0 };
  }

  const [events, total] = await Promise.all([
    EventModel.find(filter)
      .populate('organizerId', 'name')
      .sort(resolveSort(query.sort))
      .skip(skip)
      .limit(limit),
    EventModel.countDocuments(filter),
  ]);

  return {
    data: events.map((e) => e.toJSON()),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getEventById(
  eventId: string,
  viewer?: { id: string; role: UserRole },
) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(eventId).populate(
    'organizerId',
    'name',
  );
  if (!event) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const isPublicStatus =
    event.status === 'approved' || event.status === 'completed';

  if (!isPublicStatus) {
    const orgId =
      typeof event.organizerId === 'object' && '_id' in event.organizerId
        ? String(event.organizerId._id)
        : String(event.organizerId);

    const canView =
      viewer && (viewer.role === 'admin' || viewer.id === orgId);
    if (!canView) {
      throw new AppError('NOT_FOUND', 404, 'Event not found.');
    }
  }

  return event.toJSON();
}

export async function createEvent(
  organizerId: string,
  input: CreateEventInput,
) {
  const startsAt = new Date(input.startsAt);
  if (startsAt <= new Date()) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Event start time must be in the future.',
      { fields: { startsAt: 'Must be in the future.' } },
    );
  }

  const event = await EventModel.create({
    title: input.title,
    description: input.description,
    category: input.category,
    venue: input.venue,
    city: input.city,
    startsAt,
    imageUrl: input.imageUrl ?? null,
    priceMinor: input.priceMinor,
    currency: env.PAYMENT_CURRENCY,
    totalSeats: input.totalSeats,
    availableSeats: input.totalSeats,
    maxPerOrder: input.maxPerOrder ?? 6,
    status: 'pending',
    organizerId,
  });

  await event.populate('organizerId', 'name');
  return event.toJSON();
}

export async function updateEvent(
  eventId: string,
  organizerId: string,
  input: UpdateEventInput,
) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(eventId);
  if (!event) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  if (String(event.organizerId) !== organizerId) {
    throw new AppError(
      'FORBIDDEN',
      403,
      'You can only edit your own events.',
    );
  }

  if (event.status === 'completed') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Completed events cannot be edited.',
    );
  }

  if (input.startsAt !== undefined) {
    const startsAt = new Date(input.startsAt);
    if (startsAt <= new Date()) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Event start time must be in the future.',
        { fields: { startsAt: 'Must be in the future.' } },
      );
    }
    event.startsAt = startsAt;
  }

  if (input.totalSeats !== undefined) {
    const soldSeats = event.totalSeats - event.availableSeats;
    if (input.totalSeats < soldSeats) {
      throw new AppError(
        'CONFLICT',
        409,
        `Total seats cannot be below ${soldSeats} already reserved or sold.`,
      );
    }
    event.availableSeats = input.totalSeats - soldSeats;
    event.totalSeats = input.totalSeats;
  }

  if (input.title !== undefined) event.title = input.title;
  if (input.description !== undefined) event.description = input.description;
  if (input.category !== undefined) event.category = input.category;
  if (input.venue !== undefined) event.venue = input.venue;
  if (input.city !== undefined) event.city = input.city;
  if (input.imageUrl !== undefined) event.imageUrl = input.imageUrl;
  if (input.priceMinor !== undefined) event.priceMinor = input.priceMinor;
  if (input.maxPerOrder !== undefined) event.maxPerOrder = input.maxPerOrder;

  await event.save();
  emitSeatUpdate({
    eventId: event.id,
    availableSeats: event.availableSeats,
    totalSeats: event.totalSeats,
  });
  await event.populate('organizerId', 'name');
  return event.toJSON();
}

export async function deleteEvent(
  eventId: string,
  actorId: string,
  actorRole: UserRole,
) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(eventId);
  if (!event) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  if (actorRole !== 'admin' && String(event.organizerId) !== actorId) {
    throw new AppError(
      'FORBIDDEN',
      403,
      'You can only delete your own events.',
    );
  }

  const hasPaidOrder = await OrderModel.exists({
    eventId: event._id,
    status: 'paid',
  });
  if (hasPaidOrder) {
    throw new AppError(
      'CONFLICT',
      409,
      'Cannot delete an event that has paid orders.',
    );
  }

  await OrderModel.updateMany(
    { eventId: event._id, status: 'pending' },
    { status: 'cancelled', expiresAt: null },
  );

  await event.deleteOne();
}

export async function completeEvent(eventId: string, organizerId: string) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(eventId);
  if (!event) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  if (String(event.organizerId) !== organizerId) {
    throw new AppError(
      'FORBIDDEN',
      403,
      'You can only complete your own events.',
    );
  }

  if (event.status !== 'approved') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Only approved events can be marked as completed.',
    );
  }

  event.status = 'completed';
  await event.save();
  emitSeatUpdate({
    eventId: event.id,
    availableSeats: event.availableSeats,
    totalSeats: event.totalSeats,
  });
  await event.populate('organizerId', 'name');
  return event.toJSON();
}

export async function listOrganizerEvents(
  organizerId: string,
  query: ListOrganizerEventsQuery,
) {
  const { page, limit, skip } = parsePagination(query.page, query.limit, 50);
  const filter: Record<string, unknown> = { organizerId };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: pattern }, { venue: pattern }, { city: pattern }];
  }

  const [events, total] = await Promise.all([
    EventModel.find(filter)
      .populate('organizerId', 'name')
      .sort(resolveSort(query.sort))
      .skip(skip)
      .limit(limit),
    EventModel.countDocuments(filter),
  ]);

  return {
    data: events.map((e) => e.toJSON()),
    meta: buildPaginationMeta(page, limit, total),
  };
}
