# Testing rules (always on)

Docs: `docs/08-TESTING.md`. Time is short, so test what a reviewer would try to break.

- Tools: vitest, supertest, mongodb-memory-server. Stripe and Firebase are replaced by fakes through `src/lib/stripe.ts` and `src/lib/firebase-admin.ts`.
- Priority order (write these first):
  1. **Seat race test**: 20 parallel `POST /orders` for 1 seat each on an event with 5 seats → exactly 5 succeed, 15 get 409 `NOT_ENOUGH_SEATS`, `availableSeats` is 0.
  2. **Role test**: attendee calls an organizer route → 403; blocked user with a valid token → 403; no token → 401.
  3. **Ownership test**: organizer B cannot edit or delete organizer A's event; attendee B cannot read or cancel attendee A's order.
  4. **Payment test**: confirm with an unpaid fake session → 409 `PAYMENT_NOT_COMPLETED`; confirm twice → same paid order, tickets created once.
  5. **Expiry test**: an expired pending order releases its seats exactly once, even if `expireStaleOrders()` runs twice at the same time.
  6. Listing: search, filter, sort, pagination return the right rows and `meta`.
- Each test has a name that reads like a sentence ("does not oversell the last seat").
- Never weaken, skip (`.skip`) or delete a test to get green. If a test is wrong, say why and fix it openly.
- Show real command output in the phase report: `npm test`.
- The seat race test file doubles as the base for `scripts/race-demo.ts` (see the `race-condition-demo` skill).
