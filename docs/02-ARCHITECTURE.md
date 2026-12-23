# 02 — Server Architecture

## Overview

```text
Next.js client (Vercel)
      │  HTTPS, JSON, Authorization: Bearer <jwt>
      ▼
Express API (Render) ──► MongoDB Atlas
      │
      ├──► Stripe (create Checkout Session, retrieve session)
      └──► Firebase Admin (verify Google ID token only)
```

The server is the only writer to the database. The client never talks to MongoDB or decides prices.

## Folder layout

```text
src/
  config/env.ts              read + validate env (the only place that touches process.env)
  db/connect.ts              mongoose connection
  models/
    user.model.ts  event.model.ts  order.model.ts
  middleware/
    verify-token.ts  require-role.ts  validate.ts
    error-handler.ts  not-found.ts  rate-limit.ts
  modules/
    auth/      auth.routes.ts  auth.controller.ts  auth.service.ts  auth.schema.ts
    users/     (PATCH /users/me)
    events/    (public listing, details, organizer CRUD, complete)
    orders/    (create, my orders, cancel, delete, organizer's event orders)
    payments/  (confirm, webhook)
    dashboard/ (stats per role)
    admin/     (users, events approval, payments list)
  lib/
    app-error.ts  async-handler.ts  jwt.ts  password.ts
    stripe.ts  firebase-admin.ts  pagination.ts  regex.ts  tickets.ts
  jobs/expire-orders.ts      expireStaleOrders() + timer start
  app.ts                     builds the Express app (no listen) so tests can import it
  server.ts                  connects the DB, starts the timer, listens
scripts/
  seed.ts                    demo users, events, orders (never in production)
  race-demo.ts               video demo, see docs/10-VIDEO-PLAN.md
tests/                       vitest + supertest
docs/learn/                  study notes for the owner (agent writes these)
```

## Request flow

1. `helmet`, `cors`, JSON parser (limit 100 kb), request id.
2. Route-specific middleware: `rateLimit` (auth only), `verifyToken`, `requireRole`, `validate(schema)`.
3. Controller calls the service with plain values (user id, parsed body).
4. Service applies the business rule, ownership check and database call.
5. Controller sends JSON. Any thrown `AppError` goes to `errorHandler`.

The Stripe webhook route is mounted **before** `express.json()` so it receives the raw body.

## Layer responsibilities

| Layer | Does | Does not |
|---|---|---|
| routes | connect URL + middleware + controller | contain logic |
| controller | read `req`, call service, set status code | query the database |
| service | rules, ownership, database access, Stripe calls | know about `req`/`res` |
| model | schema, indexes, `toJSON` mapping | business rules |

## Cross-cutting decisions

- **Errors:** `AppError(code, status, message, details?)`. One handler. See `04-API-CONTRACT.md` for codes.
- **IDs:** MongoDB `_id` is exposed as `id` (string) through a `toJSON` transform.
- **Time:** `Date` in the database. `expiresAt` is an absolute time.
- **Money:** integer minor units. Total = `unitPriceMinor × quantity`, computed in the service.
- **Logging:** a small logger (`pino` or `console` wrapper) with request id; no bodies on auth routes.
- **Health:** `GET /api/health` returns `{ status: 'ok' }` and does not touch Stripe.
- **Cold start:** Render's free plan may sleep. The client shows a loading state; the README says so.

## What we deliberately do not use

No ORM beyond Mongoose, no NestJS, no GraphQL, no Redis, no queue system, no microservices,
no dependency-injection library. One process, one database.
