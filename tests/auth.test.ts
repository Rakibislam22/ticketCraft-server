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
import { setGoogleVerifierForTests } from '../src/lib/google-oauth.ts';
import { UserModel } from '../src/models/user.model.ts';
import { clearMemoryDb, startMemoryDb, stopMemoryDb } from './helpers/db.ts';

describe('Auth, JWT, roles, and admin user management', () => {
  beforeAll(async () => {
    await startMemoryDb();
  });

  afterEach(async () => {
    setGoogleVerifierForTests(null);
    await clearMemoryDb();
  });

  afterAll(async () => {
    await stopMemoryDb();
  });

  it('rejects admin registration, duplicate email, and weak password (Test 7)', async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fakeadmin@example.com',
      password: 'Password123',
      role: 'admin',
    });
    expect(adminRes.status).toBe(400);
    expect(adminRes.body.error.code).toBe('VALIDATION_ERROR');

    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '123',
      role: 'attendee',
    });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.error.code).toBe('VALIDATION_ERROR');

    const first = await request(app).post('/api/auth/register').send({
      name: 'Tasnim Rahman',
      email: 'tasnim@example.com',
      password: 'Password123',
      role: 'attendee',
    });
    expect(first.status).toBe(201);
    expect(first.body.token).toBeTruthy();
    expect(first.body.user.passwordHash).toBeUndefined();

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Tasnim Two',
      email: 'TASNIM@example.com',
      password: 'Password123',
      role: 'attendee',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('CONFLICT');
  });

  it('returns the same 401 response for wrong password and unknown email (Test 8)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Nadia Karim',
      email: 'nadia@example.com',
      password: 'Password123',
      role: 'attendee',
    });

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'nadia@example.com',
      password: 'WrongPassword',
    });
    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword',
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPass.body.error).toEqual(unknownEmail.body.error);
  });

  it('supports Google OAuth login with verified ID token', async () => {
    setGoogleVerifierForTests(async () => ({
      email: 'farhan@example.com',
      name: 'Farhan Ahmed',
      picture: 'https://example.com/avatar.png',
    }));

    const res = await request(app).post('/api/auth/google').send({
      idToken: 'fake-google-id-token',
      role: 'organizer',
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('farhan@example.com');
    expect(res.body.user.role).toBe('organizer');
    expect(res.body.user.authProvider).toBe('google');
  });

  it('rejects missing, garbage, and expired tokens with 401 (Test 3)', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const garbage = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-jwt');
    expect(garbage.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'attendee' },
      env.JWT_SECRET,
      { expiresIn: -10 },
    );
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
    expect(expired.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('blocks a user with 403 USER_BLOCKED even with a valid token (Test 4)', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Rafiq Hasan',
      email: 'rafiq@example.com',
      password: 'Password123',
      role: 'attendee',
    });
    const token = reg.body.token as string;
    const userId = reg.body.user.id as string;

    await UserModel.findByIdAndUpdate(userId, { status: 'blocked' });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(403);
    expect(meRes.body.error.code).toBe('USER_BLOCKED');
  });

  it('blocks non-admin from /api/admin/users with 403 (Test 5)', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Attendee User',
      email: 'att@example.com',
      password: 'Password123',
      role: 'attendee',
    });

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('prevents admin from demoting self or removing last admin (Test 16)', async () => {
    const admin = await UserModel.create({
      name: 'Main Admin',
      email: 'admin@example.com',
      passwordHash: 'hash',
      role: 'admin',
    });
    const adminToken = jwt.sign(
      { sub: admin.id, role: 'admin' },
      env.JWT_SECRET,
      { expiresIn: '1h' },
    );

    const selfDemote = await request(app)
      .patch(`/api/admin/users/${admin.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'attendee' });
    expect(selfDemote.status).toBe(409);

    const selfBlock = await request(app)
      .patch(`/api/admin/users/${admin.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'blocked' });
    expect(selfBlock.status).toBe(409);

    const otherAdmin = await UserModel.create({
      name: 'Second Admin',
      email: 'admin2@example.com',
      passwordHash: 'hash',
      role: 'admin',
    });

    const demoteSecond = await request(app)
      .patch(`/api/admin/users/${otherAdmin.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'organizer' });
    expect(demoteSecond.status).toBe(200);
    expect(demoteSecond.body.role).toBe('organizer');
  });
});
