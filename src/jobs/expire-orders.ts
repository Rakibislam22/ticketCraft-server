import { EventModel } from '../models/event.model.ts';
import { OrderModel } from '../models/order.model.ts';

export async function expireStaleOrders(): Promise<number> {
  const now = new Date();
  const staleOrders = await OrderModel.find({
    status: 'pending',
    expiresAt: { $lte: now },
  }).select('_id eventId quantity');

  let expiredCount = 0;

  for (const stale of staleOrders) {
    // Conditional update guarantees seats are released at most once even under parallel runs.
    const updated = await OrderModel.findOneAndUpdate(
      { _id: stale._id, status: 'pending' },
      { status: 'expired', expiresAt: null },
      { returnDocument: 'after' },
    );

    if (updated) {
      await EventModel.findByIdAndUpdate(updated.eventId, {
        $inc: { availableSeats: updated.quantity },
      });
      expiredCount += 1;
    }
  }

  return expiredCount;
}

export function startExpiryJob(intervalMs = 60_000): ReturnType<typeof setInterval> {
  return setInterval(() => {
    expireStaleOrders().catch((err: unknown) => {
      console.error('Order expiry job error:', err);
    });
  }, intervalMs);
}
