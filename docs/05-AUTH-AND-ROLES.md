# 05 — Auth and Roles

Covers R1, R2.

## Register and login (email + password)

1. `POST /auth/register` — validate with zod → reject role `admin` → lowercase email → `bcryptjs.hash(password, 12)` → create user → sign JWT → `201 { token, user }`.
2. `POST /auth/login` — find user by email (select `passwordHash`) → compare → blocked check → sign JWT → `200 { token, user }`.
3. Wrong email and wrong password return the same message.

## Google login

```text
Browser: Firebase signInWithPopup(Google) → user.getIdToken()
Browser → POST /auth/google { idToken, role? }
Server: firebase-admin verifyIdToken(idToken) → uid, email, name, picture, email_verified
Server: find user by email
          found     → blocked check → sign our JWT
          not found → create (authProvider 'google', role from body: attendee or organizer, default attendee) → sign our JWT
```

Rules: use the verified token's email and name, never the body's. If a password account
exists with the same email, link only if `email_verified` is true; otherwise 409 `CONFLICT`.
The client never receives a Firebase token as its session; it gets our JWT.

## JWT

- Claims: `sub` (user id), `role`. HS256. Lifetime `JWT_EXPIRES_IN` (default `7d`). Secret ≥ 32 chars.
- `verifyToken` flow:
  1. Header `Authorization: Bearer <token>` present, else 401 `UNAUTHENTICATED`.
  2. `jwt.verify` (expired → 401 `TOKEN_EXPIRED`, anything else → 401 `UNAUTHENTICATED`).
  3. Load user by `sub`. Missing → 401. `blocked` → 403 `USER_BLOCKED`.
  4. `req.user = { id, role, status }` taken from the database row.
- `requireRole('organizer')` compares `req.user.role`. Fails with 403 `FORBIDDEN`.

Why load the user every time: if an admin blocks a user or changes a role, the old token stops working
for that action immediately. The cost is one indexed query per private request. That is fine here.

## Roles and permissions

See "Who can call what" in `04-API-CONTRACT.md`. Summary:

- **attendee:** browse, buy, own orders, own profile.
- **organizer:** create/edit/complete/delete own events, see sales and orders of own events.
- **admin:** users (list, change role, block), approve/reject events, delete events, all payments, platform stats.

## Admin rules

- Admin accounts come from `npm run seed` (and the role-change endpoint). Never from public registration.
- An admin cannot change their own role or status (409).
- The last remaining admin cannot be demoted (409).
- Changing a role does not edit events or orders the user already owns.

## Token storage (text to adapt for the README)

The client keeps the JWT in `localStorage` and sends it in the `Authorization` header.
Reason: the client (Vercel) and the API (Render) are on different domains. Cross-site
cookies are blocked or restricted by modern browsers, so an httpOnly cookie would be
fragile for this setup. Trade-off: JavaScript can read `localStorage`, so an XSS bug
could steal the token. Mitigations: React escapes output, no `dangerouslySetInnerHTML`,
a short list of third-party scripts, a 7-day token, and the server re-checks the
user's role and status on every request. In a larger system I would put both
frontend and API on one site and use an httpOnly, `SameSite` cookie with a refresh token.

## Rate limits and abuse

20 requests per 15 minutes per IP on `/auth/login`, `/auth/register` and `/auth/google`.
Use a clear 429 `RATE_LIMITED` message.
