# Changelog

All notable changes to **Event Tickets API (server)** are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Dates are `YYYY-MM-DD` in `Asia/Dhaka`.

## How to write an entry

- Add the line under `[Unreleased]` in the **same commit** as the change.
- One line per change, written for a reader who did not see the code: what changed and the effect.
- Categories: **Added**, **Changed**, **Fixed**, **Removed**, **Security**, **Breaking**,
  **Contract** (API contract change; the client repo gets the same line), **Decisions**, **Docs**.
- Add the requirement ID when it applies, for example `(R4.3)`.
- Never put secrets, tokens, real emails or card data in an entry.
- Before submission: rename `[Unreleased]` to `[1.0.0] — YYYY-MM-DD` and start a new empty `[Unreleased]`.

---

## [Unreleased]

### Added
- Agent setup for the server: `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, rules, skills (including `unslop`), workflows and docs `01`–`11`.
- API contract v1.0 in `docs/04-API-CONTRACT.md`, shared with the client repo.
- Express app skeleton (`src/app.ts`, `src/server.ts`), `zod` env validation (`src/config/env.ts`), MongoDB connection (`src/db/connect.ts`), `GET /api/health`, `AppError`, and global error/404 handlers.
- Vitest + Supertest + `mongodb-memory-server` test setup with `tests/health.test.ts` and `tsconfig.build.json`.
- User model (`src/models/user.model.ts`), password hashing (`bcryptjs`), and JWT helpers (`src/lib/jwt.ts`) (R2.1, R2.3).
- Auth routes (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`) and `PATCH /api/users/me` (R2.1, R2.2) (needs owner review).
- Admin user management routes (`GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/status`) with self-target and last-admin guards (R1.4).
- Auth and admin integration tests in `tests/auth.test.ts`.
- Event model (`src/models/event.model.ts`), public listing with search/filter/sort/pagination (`GET /api/events`, `GET /api/events/:id`), organizer event CRUD (`POST/PATCH/DELETE /api/events`, `PATCH /api/events/:id/complete`, `GET /api/organizer/events`), and admin event approval (`GET /api/admin/events`, `PATCH /api/admin/events/:id/status`) (R3.1, R3.2, R3.3).
- Event integration tests in `tests/events.test.ts`.
- Orders model (`src/models/order.model.ts`), atomic seat reservation (`POST /api/orders`), order history/cancel/delete (`GET /api/orders/my`, `GET /api/orders/:id`, `PATCH /api/orders/:id/cancel`, `DELETE /api/orders/:id`), and organizer event orders (`GET /api/organizer/events/:id/orders`) (R3.1, R4.1, R4.3) (needs owner review).
- Stripe payment confirmation (`POST /api/payments/confirm`), `expireStaleOrders()` background job (`src/jobs/expire-orders.ts`), role-based `GET /api/dashboard/stats`, and `GET /api/admin/payments` (R1.3, R4.2, R4.4) (needs owner review).
- Real-time seat availability SSE stream (`GET /api/events/:id/stream`, `src/lib/seat-events.ts`), `scripts/race-demo.ts` (`npm run race-demo`), and partial-quantity parallel race test (`tests/orders.test.ts`) (R4.3).
- Render deployment configuration (`render.yaml`, `engines.node >= 22.0.0`, `trust proxy` for rate limiting, trailing-slash stripping on `CLIENT_URL`) and production `README.md` (R5.2, R5.4).
- Demo seed script (`scripts/seed.ts`, `npm run seed`) populating 6 users, 12 Bangladeshi events with image URLs, and 7 sample orders.

### Changed
- Enforced a dedicated MongoDB database name (`MONGODB_DB_NAME`, default `ticketcraft`) in `src/db/connect.ts` and `src/config/env.ts` so Atlas connections do not fall back to the default `test` database.
- Replaced `firebase-admin` with `google-auth-library` (`GOOGLE_CLIENT_ID`) for Google OAuth ID token verification (needs owner review).

### Fixed
- Replaced deprecated Mongoose `new: true` option with `returnDocument: 'after'` and returned a generic payment-unavailable message to clients when `STRIPE_SECRET_KEY` is unconfigured.
- Moved `typescript` and runtime `@types/*` packages to `dependencies` and made `mongodb-memory-server` import dynamic in `src/db/connect.ts` so Render production builds (`NODE_ENV=production`) succeed.
- Configured `helmet` with `crossOriginResourcePolicy: 'cross-origin'` and added `http://127.0.0.1:3000` to development CORS origins so browser requests from the client are not blocked.
- Added local development env fallbacks and automatic in-memory MongoDB fallback in `src/config/env.ts` and `src/db/connect.ts` when `MONGODB_URI` is unset outside production.

### Security
- Added `verifyToken`, `requireRole`, `validate` (zod), `helmet`, `cors`, and `authRateLimiter` (`express-rate-limit`), and refused `sk_live_` Stripe keys at startup (R2.4, R2.5, R2.7) (needs owner review).

### Decisions
- Defaults D1–D14 proposed in `docs/decisions.md`; none confirmed by the owner yet.
- `D6-v2` in `docs/decisions.md`: switched Google login method from Firebase to Google OAuth 2.0 (`google-auth-library`).

### Docs
- Added the server project structure tree and full API route reference tables to `README.md`.
