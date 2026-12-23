# Auth and security rules (apply to `src/middleware/**`, `src/modules/auth/**`, `src/modules/admin/**`)

Docs: `docs/05-AUTH-AND-ROLES.md`.

## Passwords
- `bcryptjs`, cost 12 (read from config). Minimum length 8. Never log or return the hash. Select it explicitly only in the login query.
- Same error text for unknown email and wrong password (`UNAUTHENTICATED`, "Invalid email or password").

## JWT
- Sign with `JWT_SECRET`, algorithm HS256, lifetime from `JWT_EXPIRES_IN` (default 7d). Payload: `sub`, `role`.
- `verifyToken`: read the `Bearer` header, verify, load the user from the database, reject if missing (401) or `blocked` (403 `USER_BLOCKED`). Attach `req.user = { id, role, status }` from the **database**, not from the token.
- Expired token → 401 `TOKEN_EXPIRED`. Any other token problem → 401 `UNAUTHENTICATED`.
- `requireRole('admin')` and friends return 403 `FORBIDDEN`. They run after `verifyToken`.

## Ownership
- Ownership is checked in the service with the user id from `req.user`:
  organizer edits only events where `organizerId == req.user.id`; attendee reads and cancels only own orders.
- Return 404 (not 403) when revealing that the resource exists would leak data.

## Roles
- Register and Google sign-up accept only `attendee` or `organizer`. Admins come from the seed script or the admin role-change endpoint.
- Admin cannot change their own role or block themselves, and the last admin cannot be demoted.

## Google login
- The client sends a Firebase ID token. Verify it with `firebase-admin` (`verifyIdToken`), then find or create the user by verified email. Never trust the email or name sent in the body. Issue our own JWT.
- If the email already exists with a password account, link by email only when Firebase marks the email as verified. Otherwise return 409 `CONFLICT`.

## Abuse limits
- Rate-limit `/auth/login`, `/auth/register`, `/auth/google` (for example 20 requests per 15 minutes per IP).
- JSON body limit. No request body logging on auth routes.

## What to tell the owner (README, interview)
- The JWT proves who the user is. The database says what the user may do now (role, blocked). That is why blocking works immediately.
- There is no refresh token and no server-side logout. Logging out deletes the token on the client. This is a stated limitation.
