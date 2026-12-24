# TicketCraft API (Server)

REST API for **TicketCraft**, an event ticketing platform with three roles (`attendee`, `organizer`, `admin`), atomic seat reservation, and Stripe Checkout (test mode).

## Demo Logins (Seed Data)

Run `npm run seed` to populate demo users, 12 Bangladeshi events, and sample orders. All demo accounts use password `Password123!`:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ticketcraft.demo` | `Password123!` |
| Organizer | `organizer1@ticketcraft.demo` | `Password123!` |
| Attendee | `attendee1@ticketcraft.demo` | `Password123!` |

## Problem

Ticketed events often suffer from overselling when multiple buyers request the last available seats at the same time, or from client-side trust bugs where prices and payment statuses are accepted from the browser. TicketCraft solves both on the server:

1. **Atomic seat reservation**: `POST /api/orders` reserves seats with one conditional MongoDB update (`availableSeats >= quantity` + `$inc`), so `availableSeats` never drops below zero even under concurrent requests.
2. **Server-verified payments**: Prices come from the database, and orders only become `paid` after the server verifies the Checkout Session with Stripe (`POST /api/payments/confirm`).

## Roles & Features

- **Attendee**: Browse approved events, reserve tickets, pay via Stripe Checkout, cancel pending orders (releasing seats), delete cancelled/expired orders, view ticket codes and dashboard stats.
- **Organizer**: Create events (submitted as `pending`), edit/complete/delete own events, view own event sales and orders.
- **Admin**: List/search users, change user roles (cannot demote self or remove the last admin), block/unblock users, approve/reject pending events, and inspect all payments.

## Tech Stack

- **Runtime & Framework**: Node.js, Express 5, TypeScript
- **Database**: MongoDB Atlas with Mongoose
- **Auth**: JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth 2.0 (`google-auth-library`)
- **Payments**: Stripe Node SDK (test mode only; `sk_live_` keys are refused at startup)
- **Validation & Security**: `zod`, `helmet`, `cors`, `express-rate-limit`
- **Testing**: `vitest`, `supertest`, `mongodb-memory-server`

## Design Decision: Atomic Seat Reservation

Instead of reading `availableSeats`, checking `>= quantity` in JavaScript, and saving, `POST /api/orders` uses a single `EventModel.findOneAndUpdate({ _id, status: 'approved', availableSeats: { $gte: quantity } }, { $inc: { availableSeats: -quantity } })`. Because MongoDB executes single-document updates atomically, two concurrent buyers competing for the last seat cannot both succeed; the second receives `409 NOT_ENOUGH_SEATS`.

## Project Structure

```text
ticketCraft-server/
├── src/
│   ├── app.ts                      # Express app setup, CORS, helmet, rate limiter, routes
│   ├── server.ts                   # Entry point, MongoDB connection, order expiry job
│   ├── config/
│   │   └── env.ts                  # Zod-validated environment variables
│   ├── db/
│   │   └── connect.ts              # MongoDB Atlas connection (in-memory fallback in dev/test)
│   ├── jobs/
│   │   └── expire-orders.ts        # Expires stale pending orders and restores seats
│   ├── lib/
│   │   ├── app-error.ts            # Typed HTTP error class
│   │   ├── async-handler.ts        # Express async route wrapper
│   │   ├── google-oauth.ts         # Google ID token and access token verification
│   │   ├── jwt.ts                  # JWT sign and verify helpers
│   │   ├── pagination.ts           # Shared page/limit/meta helper
│   │   ├── password.ts             # bcryptjs hash and compare helpers
│   │   ├── regex.ts                # Safe regex escaping for search filters
│   │   ├── seat-events.ts          # In-memory EventEmitter for SSE seat updates
│   │   ├── stripe.ts               # Stripe Checkout Session creation and retrieval (test mode)
│   │   └── tickets.ts              # Unique ticket code generator
│   ├── middleware/
│   │   ├── error-handler.ts        # Central Express error handler
│   │   ├── not-found.ts            # 404 handler
│   │   ├── optional-auth.ts        # Attaches req.user when a valid Bearer token is present
│   │   ├── rate-limit.ts           # Rate limiter for auth endpoints
│   │   ├── require-role.ts         # Role guard middleware
│   │   ├── validate.ts             # Zod request validation (body, query, params)
│   │   └── verify-token.ts         # JWT verification and live user status/role check
│   ├── models/
│   │   ├── event.model.ts          # Event schema and indexes
│   │   ├── order.model.ts          # Order and Ticket schemas
│   │   └── user.model.ts           # User schema
│   └── modules/
│       ├── admin/                  # Admin user management, event moderation, payment logs
│       ├── auth/                   # Register, email/password login, Google OAuth, /me
│       ├── dashboard/              # Role-scoped overview stats (attendee, organizer, admin)
│       ├── events/                 # Public catalogue, SSE stream, organizer CRUD, orders
│       ├── orders/                 # Atomic seat reservation, order list/detail, cancel, delete
│       ├── payments/               # Stripe Checkout Session verification
│       └── users/                  # Profile update (PATCH /api/users/me)
├── scripts/
│   ├── race-demo.ts                # Concurrent reservation test script against a running server
│   └── seed.ts                     # Seeds demo users, 12 Bangladeshi events, and sample orders
└── tests/
    ├── helpers/
    │   └── db.ts                   # Test database setup helper
    ├── auth.test.ts                # Auth and admin user management tests
    ├── events.test.ts              # Public catalogue, organizer CRUD, and admin approval tests
    ├── health.test.ts              # Health check test
    └── orders.test.ts              # Atomic seat reservation and parallel race tests
```

## API Routes

All routes are mounted under `/api`. Protected routes expect `Authorization: Bearer <token>`.

### Health

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ ok: true }` when the server is up |

### Auth & Users

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register with `{ name, email, password, role }` (`attendee` or `organizer`); returns `201 { token, user }` |
| `POST` | `/api/auth/login` | Public | Sign in with `{ email, password }`; returns `200 { token, user }` |
| `POST` | `/api/auth/google` | Public | Sign in with Google `{ idToken?, accessToken?, role? }`; returns `200 { token, user }` |
| `GET` | `/api/auth/me` | Authenticated | Get the current user profile |
| `PATCH` | `/api/users/me` | Authenticated | Update own `{ name?, photoUrl? }` |

### Events & Organizer

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/events` | Public | List approved events with `q, category, city, minPrice, maxPrice, from, to, availableOnly, sort, page, limit` |
| `GET` | `/api/events/:id/stream` | Public | Server-Sent Events (SSE) stream pushing `{ availableSeats, totalSeats }` updates |
| `GET` | `/api/events/:id` | Public / Owner / Admin | Get event details (public for `approved`/`completed`; owning organizer or `admin` for other statuses) |
| `POST` | `/api/events` | `organizer` | Create a new event (submitted with status `pending`) |
| `PATCH` | `/api/events/:id` | `organizer` (owner) | Edit own event |
| `DELETE` | `/api/events/:id` | `organizer` (owner) or `admin` | Delete an event (`409` if paid orders exist) |
| `PATCH` | `/api/events/:id/complete` | `organizer` (owner) | Mark an `approved` event as `completed` |
| `GET` | `/api/organizer/events` | `organizer` | List own events with `q, status, sort, page, limit` |
| `GET` | `/api/organizer/events/:id/orders` | `organizer` (owner) | List orders for a specific owned event (`status, page, limit`) |

### Orders & Payments

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | `attendee` | Atomically reserve seats (`{ eventId, quantity }`) and create a Stripe Checkout Session; returns `201 { order, checkoutUrl }` |
| `GET` | `/api/orders/my` | `attendee` | List own orders (`status, page, limit`) |
| `GET` | `/api/orders/:id` | Owner / Event Organizer / `admin` | Get order details and issued ticket codes |
| `PATCH` | `/api/orders/:id/cancel` | `attendee` (owner) | Cancel a `pending` order and restore reserved seats |
| `DELETE` | `/api/orders/:id` | `attendee` (owner) | Delete a `cancelled` or `expired` order |
| `POST` | `/api/payments/confirm` | `attendee` (owner) | Verify Stripe Checkout `{ sessionId }`, mark order `paid`, and issue ticket codes |

### Dashboard & Admin

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Authenticated | Role-scoped overview stats and chart series |
| `GET` | `/api/admin/users` | `admin` | List/search users (`q, role, status, page, limit`) |
| `PATCH` | `/api/admin/users/:id/role` | `admin` | Update a user's `{ role }` (blocks self-demotion and removing the last admin) |
| `PATCH` | `/api/admin/users/:id/status` | `admin` | Block or unblock a user (`{ status }`) |
| `GET` | `/api/admin/events` | `admin` | List all events for moderation (`q, status, page, limit`) |
| `PATCH` | `/api/admin/events/:id/status` | `admin` | Approve or reject an event (`{ status: 'approved' \| 'rejected', reason? }`) |
| `GET` | `/api/admin/payments` | `admin` | List payment records (`status, from, to, page, limit`) |

## Local Setup

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

## Scripts

- `npm run dev`: Start dev server with `tsx watch`
- `npm run build`: Compile TypeScript to `dist/`
- `npm start`: Run `node dist/server.js`
- `npm run typecheck`: Run `tsc --noEmit`
- `npm test`: Run `vitest run`
- `npm run seed`: Seed demo data (requires `--force` in production)

## Deploy on Render

- **Build command**: `npm ci && npm run build`
- **Start command**: `npm start`
- **Health check path**: `/api/health`
- **Environment variables**: `NODE_ENV=production`, `MONGODB_URI`, `MONGODB_DB_NAME=ticketcraft`, `CLIENT_URL` (your Vercel URL), `JWT_SECRET` (32+ chars), `STRIPE_SECRET_KEY` (`sk_test_...`), `GOOGLE_CLIENT_ID`.
- Note: Render free-tier instances sleep after idle periods; hitting `/api/health` wakes the server up.

## Live Links

- **Server API**: https://ticketcraft-server.onrender.com
- **Client App**: https://ticket-craft-client.vercel.app
