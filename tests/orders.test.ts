import jwt from 'jsonwebtoken';
import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest';
import { app } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { expireStaleOrders } from '../src/jobs/expire-orders.ts';
import { setStripeForTests } from '../src/lib/stripe.ts';
import { EventModel } from '../src/models/event.model.ts';
import { OrderModel } from '../src/models/order.model.ts';
import { UserModel } from '../src/models/user.model.ts';
import { clearMemoryDb, startMemoryDb, stopMemoryDb } from './helpers/db.ts';

function makeToken(userId: string, role: 'attendee' | 'organizer' | 'admin') {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, { expiresIn: '1h' });
}

describe('Orders, atomic seat reservation, payments, expiry, and stats', () => {
  beforeAll(async () => {
    await startMemoryDb();
  });

  afterEach(async () => {
    setStripeForTests(null);
    await clearMemoryDb();
  });

  afterAll(async () => {
    await stopMemoryDb();
  });

  it('prevents overselling under 20 parallel buyers for 5 seats (Test 1)', async () => {
    const org = await UserModel.create({
      name: 'Org',
      email: 'org@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const buyers = await Promise.all(
      Array.from({ length: 20 }).map((_, idx) =>
        UserModel.create({
          name: `Buyer ${idx}`,
          email: `buyer${idx}@example.com`,
          passwordHash: 'hash',
          role: 'attendee',
        }),
      ),
    );
    const event = await EventModel.create({
      title: 'Limited Seat Concert',
      description: 'Only five seats available.',
      category: 'music',
      venue: 'Studio',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 1000,
      currency: 'usd',
      totalSeats: 5,
      availableSeats: 5,
      status: 'approved',
      organizerId: org.id,
    });

    let counter = 0;
    setStripeForTests({
      async createCheckoutSession() {
        counter += 1;
        return {
          sessionId: `cs_test_${counter}`,
          checkoutUrl: `https://checkout.stripe.com/pay/cs_test_${counter}`,
        };
      },
      async retrieveCheckoutSession(sessionId) {
        return { sessionId, paymentStatus: 'unpaid' };
      },
    });

    const responses = await Promise.all(
      buyers.map((buyer) =>
        request(app)
          .post('/api/orders')
          .set('Authorization', `Bearer ${makeToken(buyer.id, 'attendee')}`)
          .send({ eventId: event.id, quantity: 1 }),
      ),
    );

    const created = responses.filter((r) => r.status === 201);
    const rejected = responses.filter(
      (r) => r.status === 409 && r.body.error.code === 'NOT_ENOUGH_SEATS',
    );

    expect(created).toHaveLength(5);
    expect(rejected).toHaveLength(15);

    const updatedEvent = await EventModel.findById(event.id);
    expect(updatedEvent?.availableSeats).toBe(0);
  });

  it('prevents partial overselling for quantity 3 across 3 parallel buyers with 5 seats (Test 2)', async () => {
    const org = await UserModel.create({
      name: 'Org',
      email: 'org-partial@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const buyers = await Promise.all(
      Array.from({ length: 3 }).map((_, idx) =>
        UserModel.create({
          name: `Partial Buyer ${idx}`,
          email: `pbuyer${idx}@example.com`,
          passwordHash: 'hash',
          role: 'attendee',
        }),
      ),
    );
    const event = await EventModel.create({
      title: 'Partial Quantity Concert',
      description: 'Five seats total, buyers request 3 each.',
      category: 'music',
      venue: 'Studio',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 0,
      currency: 'usd',
      totalSeats: 5,
      availableSeats: 5,
      maxPerOrder: 5,
      status: 'approved',
      organizerId: org.id,
    });

    const responses = await Promise.all(
      buyers.map((buyer) =>
        request(app)
          .post('/api/orders')
          .set('Authorization', `Bearer ${makeToken(buyer.id, 'attendee')}`)
          .send({ eventId: event.id, quantity: 3 }),
      ),
    );

    const created = responses.filter((r) => r.status === 201);
    const rejected = responses.filter(
      (r) => r.status === 409 && r.body.error.code === 'NOT_ENOUGH_SEATS',
    );

    expect(created).toHaveLength(1);
    expect(rejected).toHaveLength(2);

    const updatedEvent = await EventModel.findById(event.id);
    expect(updatedEvent?.availableSeats).toBe(2);
  });

  it('confirms Stripe payment idempotently and rejects unpaid session (Test 9)', async () => {
    const org = await UserModel.create({
      name: 'Org',
      email: 'org2@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const attendee = await UserModel.create({
      name: 'Buyer',
      email: 'buyer@example.com',
      passwordHash: 'hash',
      role: 'attendee',
    });
    const event = await EventModel.create({
      title: 'Tech Meetup',
      description: 'Engineering meetup in Dhaka.',
      category: 'tech',
      venue: 'EMK Center',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 1500,
      currency: 'usd',
      totalSeats: 10,
      availableSeats: 10,
      status: 'approved',
      organizerId: org.id,
    });

    let stripePaid = false;
    setStripeForTests({
      async createCheckoutSession() {
        return {
          sessionId: 'cs_test_confirm_1',
          checkoutUrl: 'https://checkout.stripe.com/pay/cs_test_confirm_1',
        };
      },
      async retrieveCheckoutSession(sessionId) {
        return {
          sessionId,
          paymentStatus: stripePaid ? 'paid' : 'unpaid',
        };
      },
    });

    const token = makeToken(attendee.id, 'attendee');
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ eventId: event.id, quantity: 2 });
    expect(orderRes.status).toBe(201);

    const unpaidConfirm = await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ sessionId: 'cs_test_confirm_1' });
    expect(unpaidConfirm.status).toBe(409);
    expect(unpaidConfirm.body.error.code).toBe('PAYMENT_NOT_COMPLETED');

    stripePaid = true;
    const firstConfirm = await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ sessionId: 'cs_test_confirm_1' });
    expect(firstConfirm.status).toBe(200);
    expect(firstConfirm.body.order.status).toBe('paid');
    expect(firstConfirm.body.order.ticketCodes).toHaveLength(2);

    const secondConfirm = await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ sessionId: 'cs_test_confirm_1' });
    expect(secondConfirm.status).toBe(200);
    expect(secondConfirm.body.order.ticketCodes).toEqual(
      firstConfirm.body.order.ticketCodes,
    );
  });

  it('releases seats once when expireStaleOrders runs twice in parallel (Test 10)', async () => {
    const org = await UserModel.create({
      name: 'Org',
      email: 'org3@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const attendee = await UserModel.create({
      name: 'Buyer',
      email: 'buyer3@example.com',
      passwordHash: 'hash',
      role: 'attendee',
    });
    const event = await EventModel.create({
      title: 'Food Festival',
      description: 'Winter food festival in Sylhet.',
      category: 'food',
      venue: 'Ground',
      city: 'Sylhet',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 500,
      currency: 'usd',
      totalSeats: 10,
      availableSeats: 7,
      status: 'approved',
      organizerId: org.id,
    });

    await OrderModel.create({
      userId: attendee.id,
      eventId: event.id,
      quantity: 3,
      unitPriceMinor: 500,
      totalMinor: 1500,
      currency: 'usd',
      status: 'pending',
      paymentStatus: 'unpaid',
      expiresAt: new Date(Date.now() - 60_000),
      stripeSessionId: 'cs_expired_1',
    });

    await Promise.all([expireStaleOrders(), expireStaleOrders()]);

    const refreshed = await EventModel.findById(event.id);
    expect(refreshed?.availableSeats).toBe(10);
  });

  it('prevents deleting event with paid orders and cancelling paid orders (Tests 11 & 13)', async () => {
    const org = await UserModel.create({
      name: 'Org',
      email: 'org4@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const attendee = await UserModel.create({
      name: 'Buyer',
      email: 'buyer4@example.com',
      passwordHash: 'hash',
      role: 'attendee',
    });
    const event = await EventModel.create({
      title: 'Book Talk',
      description: 'Author talk in Rajshahi.',
      category: 'education',
      venue: 'Hall',
      city: 'Rajshahi',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 0,
      currency: 'usd',
      totalSeats: 20,
      availableSeats: 20,
      status: 'approved',
      organizerId: org.id,
    });

    const attToken = makeToken(attendee.id, 'attendee');
    const freeOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${attToken}`)
      .send({ eventId: event.id, quantity: 2 });
    expect(freeOrder.status).toBe(201);
    expect(freeOrder.body.order.status).toBe('paid');

    const cancelPaid = await request(app)
      .patch(`/api/orders/${freeOrder.body.order.id}/cancel`)
      .set('Authorization', `Bearer ${attToken}`);
    expect(cancelPaid.status).toBe(409);

    const deleteEventRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${makeToken(org.id, 'organizer')}`);
    expect(deleteEventRes.status).toBe(409);
  });

  it('returns role-specific stats on GET /api/dashboard/stats (Test 17)', async () => {
    const admin = await UserModel.create({
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: 'hash',
      role: 'admin',
    });
    const org = await UserModel.create({
      name: 'Org',
      email: 'org5@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const att = await UserModel.create({
      name: 'Att',
      email: 'att5@example.com',
      passwordHash: 'hash',
      role: 'attendee',
    });

    const attStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${makeToken(att.id, 'attendee')}`);
    expect(attStats.status).toBe(200);
    expect(attStats.body.role).toBe('attendee');

    const orgStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${makeToken(org.id, 'organizer')}`);
    expect(orgStats.status).toBe(200);
    expect(orgStats.body.role).toBe('organizer');

    const adminStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${makeToken(admin.id, 'admin')}`);
    expect(adminStats.status).toBe(200);
    expect(adminStats.body.role).toBe('admin');
    expect(adminStats.body.totals.users).toBe(3);
  });
});
