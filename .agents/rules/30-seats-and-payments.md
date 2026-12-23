# Seats and payments rules (apply to `src/modules/orders/**`, `src/modules/payments/**`, `src/jobs/**`)

Docs: `docs/06-SEATS-AND-PAYMENTS.md`. This is the code the owner will teach in the videos. Keep it small and readable.

## Seats
- Reserve with one call:
  `Event.findOneAndUpdate({ _id, status: 'approved', startsAt: { $gt: now }, availableSeats: { $gte: quantity } }, { $inc: { availableSeats: -quantity } }, { new: true })`.
  `null` means not enough seats (or event not buyable): fail with 409 and a message that says which.
- Never `findById` → check → `save()` for seats. Never decrement in application memory.
- Release with `$inc: { availableSeats: +quantity }` only after the order moved out of `pending` by a conditional update
  (`Order.findOneAndUpdate({ _id, status: 'pending' }, { status: 'cancelled' | 'expired' })`). If that update returns `null`, someone else already handled it: do not release.
- Invariant: `0 <= availableSeats <= totalSeats`. A test checks it after the race test.

## Order creation order of operations
1. Validate input. Load event for price and currency (read only).
2. Reserve seats (atomic).
3. Create the `pending` order with `expiresAt`, a snapshot of the unit price, and the total.
4. Create the Stripe Checkout Session with `client_reference_id` and `metadata.orderId`; store `stripeSessionId` and `checkoutUrl`.
5. If step 3 or 4 fails: release the seats (and cancel the order if it exists), then return the error. Never leave seats reserved without an order.

## Payment confirmation
- `POST /payments/confirm` loads the order for `req.user`, retrieves the session from Stripe by id, checks all of:
  session id equals the order's `stripeSessionId`, `payment_status === 'paid'`, amount and currency equal the order's total and currency.
- Then `Order.findOneAndUpdate({ _id, status: 'pending' }, { status: 'paid', paymentStatus: 'paid', paidAt, ticketCodes })`.
  If the order is already `paid`, return it (idempotent). If it is `expired` or `cancelled` but Stripe says paid, return 409 `INVALID_STATE` and log it; this is a documented limitation (no refunds in scope).
- Ticket codes: `crypto.randomBytes`, one per ticket, prefix `ET-`.

## Expiry
- `expireStaleOrders()` finds `pending` orders with `expiresAt < now`, moves each to `expired` with the conditional update, releases seats once, and asks Stripe to expire the session (best effort, ignore failure).
- Run it on a timer (`setInterval`, every 60 seconds) and also at the start of `GET /events/:id`, `POST /orders` and `GET /orders/my`, because a free host may sleep and skip timers.
- Safe to run twice at the same time.

## Stripe
- Test keys only. Amounts come from the database. Never from the request.
- Check each Stripe parameter against the official docs in this session (`stripe-sandbox-check` skill) and record it in `docs/source-register.md`.
- Wrap the Stripe client in `src/lib/stripe.ts` so tests can replace it.
- Webhook (optional): verify the signature on the raw body before reading anything. Use `express.raw` only on that route.

## Business rules to enforce and test
- Buy only `approved`, future events. Quantity from 1 to `maxPerOrder`.
- An organizer cannot buy tickets. Only attendees create orders.
- Delete an event only if it has no `paid` orders.
- Cannot lower `totalSeats` below seats already sold.
