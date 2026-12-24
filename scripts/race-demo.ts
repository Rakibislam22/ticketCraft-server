import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { EventModel } from '../src/models/event.model.ts';
import { UserModel } from '../src/models/user.model.ts';

async function runUnsafeDemo(eventId: string, buyers: number): Promise<void> {
  let successes = 0;

  await Promise.all(
    Array.from({ length: buyers }).map(async () => {
      // UNSAFE: read -> check -> save in separate steps.
      const ev = await EventModel.findById(eventId);
      if (!ev || ev.availableSeats < 1) {
        return;
      }
      await new Promise((r) => setTimeout(r, 15));
      ev.availableSeats -= 1;
      await ev.save();
      successes += 1;
    }),
  );

  const finalEvent = await EventModel.findById(eventId);
  console.log(
    `[UNSAFE] ${buyers} parallel buyers for 5 seats -> ${successes} succeeded, final availableSeats = ${finalEvent?.availableSeats}`,
  );
}

async function runSafeDemo(eventId: string, buyers: number): Promise<void> {
  let successes = 0;
  let rejected = 0;

  await Promise.all(
    Array.from({ length: buyers }).map(async () => {
      // SAFE: single atomic conditional update.
      const updated = await EventModel.findOneAndUpdate(
        { _id: eventId, availableSeats: { $gte: 1 } },
        { $inc: { availableSeats: -1 } },
        { returnDocument: 'after' },
      );
      if (updated) {
        successes += 1;
      } else {
        rejected += 1;
      }
    }),
  );

  const finalEvent = await EventModel.findById(eventId);
  console.log(
    `[SAFE]   ${buyers} parallel buyers for 5 seats -> ${successes} succeeded, ${rejected} rejected, final availableSeats = ${finalEvent?.availableSeats}`,
  );
}

async function main(): Promise<void> {
  const server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());

  try {
    const org = await UserModel.create({
      name: 'Demo Organizer',
      email: 'race-demo-org@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });

    const unsafeEvent = await EventModel.create({
      title: 'Unsafe Race Event',
      description: 'Demonstrating read-check-save race condition.',
      category: 'tech',
      venue: 'EMK Center',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 500,
      currency: 'usd',
      totalSeats: 5,
      availableSeats: 5,
      status: 'approved',
      organizerId: org.id,
    });

    const safeEvent = await EventModel.create({
      title: 'Safe Atomic Event',
      description: 'Demonstrating atomic findOneAndUpdate reservation.',
      category: 'tech',
      venue: 'EMK Center',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 500,
      currency: 'usd',
      totalSeats: 5,
      availableSeats: 5,
      status: 'approved',
      organizerId: org.id,
    });

    await runUnsafeDemo(unsafeEvent.id, 15);
    await runSafeDemo(safeEvent.id, 15);
  } finally {
    await mongoose.disconnect();
    await server.stop();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
