# 08 — Testing (server)

## Automated (must exist)

Setup: vitest, supertest, mongodb-memory-server. The Express `app` is imported from `src/app.ts`
without listening. Stripe and Firebase come from `src/lib/*` wrappers that tests replace with fakes.
Verify the packages' current APIs in the docs before using them.

| # | Test | Proves |
|---|---|---|
| 1 | 20 parallel buyers, 5 seats, 1 ticket each → 5 × 201, 15 × 409 `NOT_ENOUGH_SEATS`, `availableSeats === 0` | R4.3 no overselling |
| 2 | Quantity 3 and 3 parallel buyers with 5 seats → total reserved ≤ 5 | partial amounts also safe |
| 3 | No token → 401; garbage token → 401; expired token → 401 `TOKEN_EXPIRED` | R2.4 |
| 4 | Blocked user with a valid token → 403 `USER_BLOCKED` | R1.4 |
| 5 | Attendee calls `POST /events` → 403; organizer calls `POST /orders` → 403; non-admin calls `/admin/users` → 403 | R2.5 |
| 6 | Organizer B `PATCH` and `DELETE` organizer A's event → 403 or 404; attendee B `GET`/cancel attendee A's order → 404 | R3.2 |
| 7 | Register with role `admin` → 400; duplicate email → 409; weak password → 400 | R2.1 |
| 8 | Login wrong password and unknown email give the same response | security |
| 9 | Confirm with a fake unpaid session → 409; paid session → order `paid`, `ticketCodes.length === quantity`; second confirm returns the same order, no new codes | R4.2 |
| 10 | Expire stale orders twice in parallel → seats released once | invariants |
| 11 | Cancel pending order → seats released; cancel paid order → 409 | R4.3 |
| 12 | Buy a `pending`, `rejected` or past event → 404 or 409 | business rule |
| 13 | Delete event with a paid order → 409; without → 204 | R3.1 |
| 14 | Reduce `totalSeats` below sold seats → 409 | invariants |
| 15 | Listing: `q`, `category`, `minPrice`/`maxPrice`, `sort`, `page`/`limit` return the right rows and `meta.total` | R3.3 |
| 16 | Admin cannot demote self; last admin cannot be demoted | R1.4 |
| 17 | `GET /dashboard/stats` returns the right shape for each role, with numbers matching the seeded data | R1.3 |

Tests 1, 5, 6, 9, 10 are the priority. If time is short, do those first.

## Manual (with the running server)

Use Postman or curl. Keep the outputs for the phase reports.

1. Register attendee and organizer; log in; call `/auth/me`.
2. Organizer creates an event → appears `pending`; admin approves it → appears in `GET /events`.
3. Attendee creates an order → get `checkoutUrl`; pay with Stripe's test card; call `confirm`; see `paid` and tickets.
4. Start a second order and let it expire (temporarily set `RESERVATION_MINUTES` low in a dev `.env` only if Stripe allows; otherwise force `expiresAt` in the database) → seats come back.
5. Admin blocks the attendee → the attendee's next call returns 403 `USER_BLOCKED`.

## Evidence format

For each test or manual check, the phase report names the test or pastes the curl and the status code.
Do not write "works" without output.
