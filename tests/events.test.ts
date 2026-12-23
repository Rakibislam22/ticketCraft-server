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
import { EventModel } from '../src/models/event.model.ts';
import { UserModel } from '../src/models/user.model.ts';
import { clearMemoryDb, startMemoryDb, stopMemoryDb } from './helpers/db.ts';

function makeToken(userId: string, role: 'attendee' | 'organizer' | 'admin') {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, { expiresIn: '1h' });
}

describe('Events CRUD, listing, ownership, and admin approval', () => {
  beforeAll(async () => {
    await startMemoryDb();
  });

  afterEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await stopMemoryDb();
  });

  it('forbids attendee from creating an event (Test 5)', async () => {
    const attendee = await UserModel.create({
      name: 'Attendee',
      email: 'att@example.com',
      passwordHash: 'hash',
      role: 'attendee',
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${makeToken(attendee.id, 'attendee')}`)
      .send({
        title: 'Unauthorized Event',
        description: 'Should be rejected with 403 forbidden.',
        category: 'tech',
        venue: 'EMK Center',
        city: 'Dhaka',
        startsAt: new Date(Date.now() + 86400_000).toISOString(),
        priceMinor: 500,
        totalSeats: 50,
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('prevents organizer B from editing or deleting organizer A event (Test 6)', async () => {
    const orgA = await UserModel.create({
      name: 'Organizer A',
      email: 'orga@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const orgB = await UserModel.create({
      name: 'Organizer B',
      email: 'orgb@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${makeToken(orgA.id, 'organizer')}`)
      .send({
        title: 'Dhaka JS Meetup',
        description: 'Monthly JavaScript and TypeScript engineering talks.',
        category: 'tech',
        venue: 'Banani Hub',
        city: 'Dhaka',
        startsAt: new Date(Date.now() + 86400_000).toISOString(),
        priceMinor: 0,
        totalSeats: 60,
      });

    expect(created.status).toBe(201);
    expect(created.body.status).toBe('pending');
    const eventId = created.body.id as string;

    const patchRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${makeToken(orgB.id, 'organizer')}`)
      .send({ title: 'Hijacked Title' });
    expect(patchRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${makeToken(orgB.id, 'organizer')}`);
    expect(delRes.status).toBe(403);
  });

  it('rejects reducing totalSeats below already sold seats (Test 14)', async () => {
    const org = await UserModel.create({
      name: 'Organizer',
      email: 'org@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });

    const event = await EventModel.create({
      title: 'Sylhet Tea Walk',
      description: 'Guided morning tour and tea tasting.',
      category: 'food',
      venue: 'Lakkatura',
      city: 'Sylhet',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 800,
      currency: 'usd',
      totalSeats: 20,
      availableSeats: 12,
      status: 'approved',
      organizerId: org.id,
    });

    const tooLow = await request(app)
      .patch(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${makeToken(org.id, 'organizer')}`)
      .send({ totalSeats: 5 });
    expect(tooLow.status).toBe(409);

    const validUpdate = await request(app)
      .patch(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${makeToken(org.id, 'organizer')}`)
      .send({ totalSeats: 30 });
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.totalSeats).toBe(30);
    expect(validUpdate.body.availableSeats).toBe(22);
  });

  it('filters, searches, sorts, and paginates public listing (Test 15)', async () => {
    const org = await UserModel.create({
      name: 'Organizer',
      email: 'org2@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });

    const now = Date.now();
    await EventModel.create([
      {
        title: 'Dhaka Tech Talk',
        description: 'Backend architecture meetup in Dhaka.',
        category: 'tech',
        venue: 'EMK Center',
        city: 'Dhaka',
        startsAt: new Date(now + 2 * 86400_000),
        priceMinor: 500,
        currency: 'usd',
        totalSeats: 50,
        availableSeats: 50,
        status: 'approved',
        organizerId: org.id,
      },
      {
        title: 'Chattogram Music Night',
        description: 'Live acoustic music performance.',
        category: 'music',
        venue: 'Theatre Institute',
        city: 'Chattogram',
        startsAt: new Date(now + 3 * 86400_000),
        priceMinor: 1500,
        currency: 'usd',
        totalSeats: 100,
        availableSeats: 100,
        status: 'approved',
        organizerId: org.id,
      },
      {
        title: 'Dhaka AI Workshop',
        description: 'Hands-on machine learning workshop.',
        category: 'tech',
        venue: 'Banani Studio',
        city: 'Dhaka',
        startsAt: new Date(now + 4 * 86400_000),
        priceMinor: 2500,
        currency: 'usd',
        totalSeats: 40,
        availableSeats: 40,
        status: 'approved',
        organizerId: org.id,
      },
      {
        title: 'Pending Hidden Event',
        description: 'Should not appear in public listing.',
        category: 'tech',
        venue: 'Secret',
        city: 'Dhaka',
        startsAt: new Date(now + 5 * 86400_000),
        priceMinor: 100,
        currency: 'usd',
        totalSeats: 20,
        availableSeats: 20,
        status: 'pending',
        organizerId: org.id,
      },
    ]);

    const res = await request(app).get(
      '/api/events?q=Dhaka&category=tech&minPrice=400&maxPrice=2600&sort=price_desc&page=1&limit=1',
    );

    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(2);
    expect(res.body.meta.totalPages).toBe(2);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Dhaka AI Workshop');
  });

  it('supports admin approval and rejection with required reason', async () => {
    const org = await UserModel.create({
      name: 'Organizer',
      email: 'org3@example.com',
      passwordHash: 'hash',
      role: 'organizer',
    });
    const admin = await UserModel.create({
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: 'hash',
      role: 'admin',
    });

    const event = await EventModel.create({
      title: 'Pending Event',
      description: 'Waiting for admin approval.',
      category: 'art',
      venue: 'Gallery',
      city: 'Dhaka',
      startsAt: new Date(Date.now() + 86400_000),
      priceMinor: 0,
      currency: 'usd',
      totalSeats: 30,
      availableSeats: 30,
      status: 'pending',
      organizerId: org.id,
    });

    const missingReason = await request(app)
      .patch(`/api/admin/events/${event.id}/status`)
      .set('Authorization', `Bearer ${makeToken(admin.id, 'admin')}`)
      .send({ status: 'rejected' });
    expect(missingReason.status).toBe(400);

    const approved = await request(app)
      .patch(`/api/admin/events/${event.id}/status`)
      .set('Authorization', `Bearer ${makeToken(admin.id, 'admin')}`)
      .send({ status: 'approved' });
    expect(approved.status).toBe(200);
    expect(approved.body.status).toBe('approved');

    const completed = await request(app)
      .patch(`/api/events/${event.id}/complete`)
      .set('Authorization', `Bearer ${makeToken(org.id, 'organizer')}`);
    expect(completed.status).toBe(200);
    expect(completed.body.status).toBe('completed');
  });
});
