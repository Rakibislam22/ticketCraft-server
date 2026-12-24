import mongoose from 'mongoose';
import { env } from '../../config/env.ts';
import { AppError } from '../../lib/app-error.ts';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination.ts';
import { emitSeatUpdate } from '../../lib/seat-events.ts';
import { getStripeAdapter } from '../../lib/stripe.ts';
import { generateTicketCodes } from '../../lib/tickets.ts';
import { EventModel } from '../../models/event.model.ts';
import { OrderModel } from '../../models/order.model.ts';
import type { UserRole } from '../../models/user.model.ts';
import type { CreateOrderInput, ListMyOrdersQuery } from './orders.schema.ts';

function sanitizeOrderForViewer(
  rawOrder: unknown,
  options: {
    includeUser: boolean;
    includeCheckoutUrl: boolean;
    includeStripeSession: boolean;
  },
) {
  const orderJson = rawOrder as Record<string, unknown>;
  if (!options.includeUser) {
    delete orderJson.user;
  }
  if (!options.includeCheckoutUrl) {
    delete orderJson.checkoutUrl;
  }
  if (!options.includeStripeSession) {
    delete orderJson.stripeSessionId;
  }
  return orderJson;
}

export async function createOrder(
  userId: string,
  userEmail: string,
  input: CreateOrderInput,
) {
  if (!mongoose.isValidObjectId(input.eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(input.eventId);
  if (!event || event.status !== 'approved' || event.startsAt <= new Date()) {
    throw new AppError(
      'NOT_FOUND',
      404,
      'Event is not available for ticket purchase.',
    );
  }

  if (input.quantity > event.maxPerOrder) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      `Maximum ${event.maxPerOrder} tickets allowed per order.`,
      { fields: { quantity: `Max ${event.maxPerOrder} per order.` } },
    );
  }

  // Atomic conditional update ensures availableSeats never drops below 0.
  const reservedEvent = await EventModel.findOneAndUpdate(
    {
      _id: input.eventId,
      status: 'approved',
      startsAt: { $gt: new Date() },
      availableSeats: { $gte: input.quantity },
    },
    { $inc: { availableSeats: -input.quantity } },
    { returnDocument: 'after' },
  );

  if (!reservedEvent) {
    const latest = await EventModel.findById(input.eventId).select(
      'availableSeats',
    );
    const left = latest?.availableSeats ?? 0;
    throw new AppError(
      'NOT_ENOUGH_SEATS',
      409,
      `Someone bought those seats first. Seats left: ${left}.`,
      { availableSeats: left },
    );
  }

  emitSeatUpdate({
    eventId: reservedEvent.id,
    availableSeats: reservedEvent.availableSeats,
    totalSeats: reservedEvent.totalSeats,
  });

  const unitPriceMinor = reservedEvent.priceMinor;
  const totalMinor = unitPriceMinor * input.quantity;
  const currency = reservedEvent.currency;

  // Decision D11: free events confirm immediately without Stripe.
  if (totalMinor === 0) {
    const order = await OrderModel.create({
      userId,
      eventId: reservedEvent.id,
      quantity: input.quantity,
      unitPriceMinor,
      totalMinor: 0,
      currency,
      status: 'paid',
      paymentStatus: 'paid',
      expiresAt: null,
      paidAt: new Date(),
      ticketCodes: generateTicketCodes(input.quantity),
    });

    await order.populate('eventId', 'title startsAt venue city imageUrl');
    const orderJson = sanitizeOrderForViewer(order.toJSON(), {
      includeUser: false,
      includeCheckoutUrl: false,
      includeStripeSession: false,
    });
    return { order: orderJson, checkoutUrl: '' };
  }

  const expiresAt = new Date(
    Date.now() + env.RESERVATION_MINUTES * 60 * 1000,
  );
  const order = await OrderModel.create({
    userId,
    eventId: reservedEvent.id,
    quantity: input.quantity,
    unitPriceMinor,
    totalMinor,
    currency,
    status: 'pending',
    paymentStatus: 'unpaid',
    expiresAt,
    paidAt: null,
    ticketCodes: [],
  });

  try {
    const session = await getStripeAdapter().createCheckoutSession({
      orderId: order.id,
      eventTitle: reservedEvent.title,
      quantity: input.quantity,
      unitPriceMinor,
      currency,
      customerEmail: userEmail,
      expiresAt,
    });

    order.stripeSessionId = session.sessionId;
    order.checkoutUrl = session.checkoutUrl;
    await order.save();
  } catch (err) {
    // Release seats if Stripe session creation fails.
    await OrderModel.findByIdAndDelete(order.id);
    const restored = await EventModel.findByIdAndUpdate(
      reservedEvent.id,
      { $inc: { availableSeats: input.quantity } },
      { returnDocument: 'after' },
    );
    if (restored) {
      emitSeatUpdate({
        eventId: restored.id,
        availableSeats: restored.availableSeats,
        totalSeats: restored.totalSeats,
      });
    }
    throw err;
  }

  await order.populate('eventId', 'title startsAt venue city imageUrl');
  const orderJson = sanitizeOrderForViewer(order.toJSON(), {
    includeUser: false,
    includeCheckoutUrl: true,
    includeStripeSession: false,
  });

  return {
    order: orderJson,
    checkoutUrl: order.checkoutUrl ?? '',
  };
}

export async function listMyOrders(userId: string, query: ListMyOrdersQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit, 50);
  const filter: Record<string, unknown> = { userId };

  if (query.status) {
    filter.status = query.status;
  }

  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .populate('eventId', 'title startsAt venue city imageUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrderModel.countDocuments(filter),
  ]);

  return {
    data: orders.map((order) =>
      sanitizeOrderForViewer(order.toJSON(), {
        includeUser: false,
        includeCheckoutUrl: order.status === 'pending',
        includeStripeSession: false,
      }),
    ),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getOrderById(
  orderId: string,
  viewerId: string,
  viewerRole: UserRole,
) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  const order = await OrderModel.findById(orderId)
    .populate('eventId', 'title startsAt venue city imageUrl organizerId')
    .populate('userId', 'name email');

  if (!order) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  const ownerId =
    typeof order.userId === 'object' && '_id' in order.userId
      ? String(order.userId._id)
      : String(order.userId);
  const eventOrgId =
    typeof order.eventId === 'object' && 'organizerId' in order.eventId
      ? String(order.eventId.organizerId)
      : '';

  const isOwner = ownerId === viewerId;
  const isEventOrganizer =
    viewerRole === 'organizer' && eventOrgId === viewerId;
  const isAdmin = viewerRole === 'admin';

  if (!isOwner && !isEventOrganizer && !isAdmin) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  return sanitizeOrderForViewer(order.toJSON(), {
    includeUser: isAdmin || isEventOrganizer,
    includeCheckoutUrl: isOwner && order.status === 'pending',
    includeStripeSession: isAdmin,
  });
}

export async function cancelPendingOrder(orderId: string, userId: string) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  const existing = await OrderModel.findById(orderId);
  if (!existing || String(existing.userId) !== userId) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  if (existing.status !== 'pending') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Only pending orders can be cancelled.',
    );
  }

  const updated = await OrderModel.findOneAndUpdate(
    { _id: orderId, userId, status: 'pending' },
    { status: 'cancelled', expiresAt: null },
    { returnDocument: 'after' },
  ).populate('eventId', 'title startsAt venue city imageUrl');

  if (!updated) {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Order is no longer pending.',
    );
  }

  const restored = await EventModel.findByIdAndUpdate(
    updated.eventId,
    { $inc: { availableSeats: updated.quantity } },
    { returnDocument: 'after' },
  );
  if (restored) {
    emitSeatUpdate({
      eventId: restored.id,
      availableSeats: restored.availableSeats,
      totalSeats: restored.totalSeats,
    });
  }

  return sanitizeOrderForViewer(updated.toJSON(), {
    includeUser: false,
    includeCheckoutUrl: false,
    includeStripeSession: false,
  });
}

export async function deleteOrder(orderId: string, userId: string) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  const order = await OrderModel.findById(orderId);
  if (!order || String(order.userId) !== userId) {
    throw new AppError('NOT_FOUND', 404, 'Order not found.');
  }

  if (order.status !== 'cancelled' && order.status !== 'expired') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Only cancelled or expired orders can be deleted.',
    );
  }

  await order.deleteOne();
}

export async function listOrganizerEventOrders(
  eventId: string,
  organizerId: string,
  query: ListMyOrdersQuery,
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
      'You can only view orders for your own events.',
    );
  }

  const { page, limit, skip } = parsePagination(query.page, query.limit, 50);
  const filter: Record<string, unknown> = { eventId };
  if (query.status) {
    filter.status = query.status;
  }

  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .populate('eventId', 'title startsAt venue city imageUrl')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrderModel.countDocuments(filter),
  ]);

  return {
    data: orders.map((order) =>
      sanitizeOrderForViewer(order.toJSON(), {
        includeUser: true,
        includeCheckoutUrl: false,
        includeStripeSession: false,
      }),
    ),
    meta: buildPaginationMeta(page, limit, total),
  };
}
