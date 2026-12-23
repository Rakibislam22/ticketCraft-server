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

### Changed
- Replaced `firebase-admin` with `google-auth-library` (`GOOGLE_CLIENT_ID`) for Google OAuth ID token verification (needs owner review).

### Fixed
- Added local development env fallbacks and automatic in-memory MongoDB fallback in `src/config/env.ts` and `src/db/connect.ts` when `MONGODB_URI` is unset outside production.

### Security
- Added `verifyToken`, `requireRole`, `validate` (zod), `helmet`, `cors`, and `authRateLimiter` (`express-rate-limit`), and refused `sk_live_` Stripe keys at startup (R2.4, R2.5, R2.7) (needs owner review).

### Decisions
- Defaults D1–D14 proposed in `docs/decisions.md`; none confirmed by the owner yet.
- `D6-v2` in `docs/decisions.md`: switched Google login method from Firebase to Google OAuth 2.0 (`google-auth-library`).
