import { AppError } from '../../lib/app-error.ts';
import { getStripeAdapter } from '../../lib/stripe.ts';
import { generateTicketCodes } from '../../lib/tickets.ts';
import { OrderModel } from '../../models/order.model.ts';

export async function confirmStripePayment(userId: string, sessionId: string) {
  const order = await OrderModel.findOne({
    stripeSessionId: sessionId,
    userId,
  }).populate('eventId', 'title startsAt venue city imageUrl');

  if (!order) {
    throw new AppError('NOT_FOUND', 404, 'We could not find this order.');
  }

  // Idempotent: second confirm call returns the same paid order without regenerating codes.
  if (order.status === 'paid') {
    const json = order.toJSON() as unknown as Record<string, unknown>;
    delete json.user;
    delete json.checkoutUrl;
    delete json.stripeSessionId;
    return { order: json };
  }

  const session = await getStripeAdapter().retrieveCheckoutSession(sessionId);
  if (session.paymentStatus !== 'paid') {
    throw new AppError(
      'PAYMENT_NOT_COMPLETED',
      409,
      'Stripe has not confirmed this payment yet.',
    );
  }

  if (order.status !== 'pending') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Your order expired before the payment was confirmed. Please contact the organizer.',
    );
  }

  const updated = await OrderModel.findOneAndUpdate(
    { _id: order.id, userId, status: 'pending' },
    {
      status: 'paid',
      paymentStatus: 'paid',
      paidAt: new Date(),
      expiresAt: null,
      ticketCodes: generateTicketCodes(order.quantity),
    },
    { returnDocument: 'after' },
  ).populate('eventId', 'title startsAt venue city imageUrl');

  if (!updated) {
    const latest = await OrderModel.findById(order.id).populate(
      'eventId',
      'title startsAt venue city imageUrl',
    );
    if (latest?.status === 'paid') {
      const json = latest.toJSON() as unknown as Record<string, unknown>;
      delete json.user;
      delete json.checkoutUrl;
      delete json.stripeSessionId;
      return { order: json };
    }
    throw new AppError(
      'INVALID_STATE',
      409,
      'Your order is no longer pending.',
    );
  }

  const json = updated.toJSON() as unknown as Record<string, unknown>;
  delete json.user;
  delete json.checkoutUrl;
  delete json.stripeSessionId;
  return { order: json };
}
