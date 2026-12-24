# TicketCraft API (Server)

REST API for **TicketCraft**, an event ticketing platform with three roles (`attendee`, `organizer`, `admin`), atomic seat reservation, and Stripe Checkout (test mode).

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

## Demo Logins (Seed Data)

Run `npm run seed` to populate demo users, 12 Bangladeshi events, and sample orders. All demo accounts use password `Password123!`:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ticketcraft.demo` | `Password123!` |
| Organizer | `organizer1@ticketcraft.demo` | `Password123!` |
| Attendee | `attendee1@ticketcraft.demo` | `Password123!` |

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

- **Server API**: `<add-render-url-after-deploy>`
- **Client App**: `<add-vercel-url-after-deploy>`
