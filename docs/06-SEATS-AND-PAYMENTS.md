# 06 — Seats, Orders and Payments

Covers R3.1, R4. This is the heart of the project and the subject of the teaching videos.

## State machines

Event: `pending → approved` (admin) · `pending → rejected` (admin) · `approved → completed` (organizer).
Orders can only be created for `approved` events whose `startsAt` is in the future.

Order:

```text
            create (seats reserved)
                 │
              pending ──pay + confirm──► paid        (final)
               │   │
   attendee    │   └─expiresAt passed─► expired      (seats released once)
   cancels     └────────────────────► cancelled      (seats released once)
```

Illegal transitions return 409 `INVALID_STATE`. Each transition is a **conditional update**:
`findOneAndUpdate({ _id, status: <expected> }, { status: <next> })`. If it returns `null`, nothing changed and no side effect (like releasing seats) runs.

## Create order (`POST /orders`)

1. `expireStaleOrders()` (cheap, keeps seat counts honest).
2. Validate `{ eventId, quantity }`. Load the event (read) for price, currency and `maxPerOrder`; check `quantity <= maxPerOrder`.
3. **Reserve:** atomic update on the event (see `.agents/rules/30-seats-and-payments.md`). `null` → 409 `NOT_ENOUGH_SEATS`.
4. Create the order: `status: 'pending'`, `unitPriceMinor` and `currency` from the event, `totalMinor = unitPriceMinor × quantity`, `expiresAt = now + RESERVATION_MINUTES`.
5. Create the Stripe Checkout Session (see below). Save `stripeSessionId` and `checkoutUrl` on the order.
6. Return `201 { order, checkoutUrl }`.
7. On any error after step 3: cancel the order (if created) and release the seats, then rethrow.

A free event (`priceMinor = 0`) skips Stripe: the order becomes `paid` immediately with tickets.
(Decide in `decisions.md` D11; default is to support it because it is one `if`.)

## Stripe Checkout Session (verify every field in the docs first)

- Mode: payment. One line item built from our database: name = event title, `unit_amount` = `unitPriceMinor`, `currency`, `quantity`.
- `success_url`: `${CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}` (Stripe fills the placeholder).
- `cancel_url`: `${CLIENT_URL}/payment/cancel?order_id=<orderId>`.
- `client_reference_id` and `metadata.orderId` = our order id.
- Session expiry: Stripe limits how short a session can live. Use `RESERVATION_MINUTES` that satisfies the limit (default 30, decision D4) and set the order's `expiresAt` to match.

## Confirm payment (`POST /payments/confirm`)

1. Load the order for `{ stripeSessionId: sessionId, userId: req.user.id }`. Not found → 404.
2. Already `paid` → return it (idempotent).
3. Retrieve the session from Stripe. Check `payment_status === 'paid'`, `client_reference_id === order.id`, amount and currency equal the order's. Else 409 `PAYMENT_NOT_COMPLETED`.
4. Conditional update `pending → paid`: set `paymentStatus`, `paidAt`, `ticketCodes`.
   If it returns `null` and the order is now `paid` (a parallel call won), return that order.
   If the order is `expired` or `cancelled` while Stripe says paid → 409 `INVALID_STATE`, log `order_paid_after_release` with the order id. Known limitation: no automatic refund.
5. Return `{ order }`.

## Cancel and delete

- `PATCH /orders/:id/cancel`: owner only, `pending → cancelled`, release seats once, ask Stripe to expire the session (best effort).
- `DELETE /orders/:id`: owner only, only `cancelled` or `expired`. Does not touch seats.

## Expiry job

`expireStaleOrders()`:
1. Find `pending` orders with `expiresAt <= now` (limit 100 per run).
2. For each, `findOneAndUpdate({ _id, status: 'pending' }, { status: 'expired' })`. If it returns the order → `$inc` the event's `availableSeats` by `quantity`; then try to expire the Stripe session; ignore Stripe errors.
3. Runs every 60 s from `server.ts`, and lazily from `GET /events/:id`, `POST /orders`, `GET /orders/my`.

## Event edits that touch seats

- `totalSeats` change: `delta = newTotal − oldTotal`. Use one conditional update:
  `{ _id, availableSeats: { $gte: -delta } }` with `$inc: { availableSeats: delta }, $set: { totalSeats: newTotal }`. If it returns `null`, the new total is below seats sold → 409 `CONFLICT`.
- Delete event: refuse if any `paid` order exists. Otherwise cancel pending orders (release not needed because the event is going away), then delete.

## Failure table (all must be handled)

| Situation | Result |
|---|---|
| Two buyers, one seat | One succeeds, one gets 409 `NOT_ENOUGH_SEATS` |
| Stripe API error while creating the session | Seats released, order cancelled, 502-style error mapped to 500 `INTERNAL` with a clear message |
| User closes the Stripe tab | Order stays `pending`; user can resume from order history until `expiresAt` |
| User clicks "back" on Stripe (`cancel_url`) | Cancel page offers resume or cancel |
| `confirm` called twice | Same paid order, tickets created once |
| `confirm` with a session of another user's order | 404 |
| Order expires, user pays late | 409 on confirm; logged; documented limitation |
| Event deleted while orders are pending | Orders cancelled; client sees 404 for the event |

## Optional: webhook (bonus, after R1–R5 pass)

`POST /payments/webhook` with `express.raw({ type: 'application/json' })`, verify the signature with `STRIPE_WEBHOOK_SECRET`, handle the "checkout session completed" event by running the same confirm logic by `client_reference_id`. Handler must be idempotent. Verify the event name in the docs first.
