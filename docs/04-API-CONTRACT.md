# 04 — API Contract v1.0 (shared by client and server)

This file is identical in both repositories and is the only place the HTTP
interface is defined. If you change an endpoint, field or error code, change it
in **both** repos in the same session and run the `sync-contract` workflow.

## Conventions

- Base URL: `<API_URL>/api`. Local: `http://localhost:5000/api`.
- JSON in, JSON out. Field names `camelCase`. Ids are strings named `id`.
- Dates: ISO 8601 UTC strings (`2026-12-30T14:00:00.000Z`). The client formats them for display.
- Money: **integers in the smallest currency unit** (`priceMinor`, `totalMinor`) plus a `currency` code. Never floats.
- Private routes need `Authorization: Bearer <jwt>`.
- JWT payload: `{ sub: <userId>, role, iat, exp }`. The role in the token is only a hint.
  The server loads the user on every private request and uses the database role and status.
- Lists return `{ data: [...], meta: { page, limit, total, totalPages } }`.
  Single items return the object directly, or `{ order, checkoutUrl }` where stated.
- Errors always look like this:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 2 seats left.", "details": {} } }
```

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | body, query or params failed the schema. `details.fields` = `{ field: message }` |
| 401 | `UNAUTHENTICATED` | no token, bad token, user not found |
| 401 | `TOKEN_EXPIRED` | token expired |
| 403 | `FORBIDDEN` | valid user, wrong role or not the owner |
| 403 | `USER_BLOCKED` | account blocked by admin |
| 404 | `NOT_FOUND` | resource missing, or hidden from this user |
| 409 | `NOT_ENOUGH_SEATS` | requested quantity is more than `availableSeats` |
| 409 | `INVALID_STATE` | action not allowed in the current status |
| 409 | `CONFLICT` | duplicate (e.g. email already registered), or rule violation |
| 409 | `PAYMENT_NOT_COMPLETED` | Stripe says the session is not paid |
| 429 | `RATE_LIMITED` | too many requests |
| 500 | `INTERNAL` | unexpected. No stack trace or internals in the message |

## Enums

- `role`: `attendee | organizer | admin`
- `userStatus`: `active | blocked`
- `category`: `music | tech | sports | food | art | business | education | other`
- `eventStatus`: `pending | approved | rejected | completed`
- `orderStatus`: `pending | paid | cancelled | expired`
- `paymentStatus`: `unpaid | paid`
- `sort` (events): `date_asc | date_desc | price_asc | price_desc | newest`

## Object shapes

```ts
type User = { id: string; name: string; email: string; role: Role; status: UserStatus;
              photoUrl: string | null; authProvider: 'password' | 'google'; createdAt: string };

type Event = { id: string; title: string; description: string; category: Category;
               venue: string; city: string; startsAt: string; imageUrl: string | null;
               priceMinor: number; currency: string; totalSeats: number; availableSeats: number;
               maxPerOrder: number; status: EventStatus; rejectionReason: string | null;
               organizer: { id: string; name: string }; createdAt: string; updatedAt: string };

type Order = { id: string;
               event: { id: string; title: string; startsAt: string; venue: string; city: string; imageUrl: string | null };
               user?: { id: string; name: string; email: string };   // only in organizer/admin views
               quantity: number; unitPriceMinor: number; totalMinor: number; currency: string;
               status: OrderStatus; paymentStatus: PaymentStatus;
               expiresAt: string | null;       // set while pending
               paidAt: string | null;
               ticketCodes: string[];          // empty until paid
               checkoutUrl?: string;           // only for the owner while pending
               stripeSessionId?: string;       // admin view only
               createdAt: string };
```

## Auth

| Method + path | Access | Body / query | Success | Notes |
|---|---|---|---|---|
| `POST /auth/register` | public | `{ name, email, password, role }` role is `attendee` or `organizer` | 201 `{ token, user }` | `admin` is rejected with 400. Email stored lowercase. Password min 8 chars. |
| `POST /auth/login` | public | `{ email, password }` | 200 `{ token, user }` | Same error for wrong email and wrong password. Blocked user gets 403 `USER_BLOCKED`. |
| `POST /auth/google` | public | `{ idToken, role? }` | 200 `{ token, user }` | `idToken` is the Firebase ID token. `role` (`attendee` or `organizer`) only used when the account is created. |
| `GET /auth/me` | any logged-in | | 200 `User` | Used by the client on page load to restore the session. |
| `PATCH /users/me` | any logged-in | `{ name?, photoUrl? }` | 200 `User` | Cannot change email or role. |

## Events

| Method + path | Access | Body / query | Success | Notes |
|---|---|---|---|---|
| `GET /events` | public | `q, category, city, minPrice, maxPrice, from, to, availableOnly, sort, page, limit` | 200 list of `Event` | Only `approved` events with `startsAt` in the future. `q` matches title, venue, city (case-insensitive). `limit` default 9, max 50. Default sort `date_asc`. |
| `GET /events/:id` | public | | 200 `Event` | `approved` and `completed` events are public. Other statuses only for the owning organizer and admin, otherwise 404. |
| `POST /events` | organizer | `{ title, description, category, venue, city, startsAt, imageUrl?, priceMinor, totalSeats, maxPerOrder? }` | 201 `Event` | Created as `pending`. `availableSeats = totalSeats`. `startsAt` must be in the future. `priceMinor >= 0`. `totalSeats` 1–100000. `maxPerOrder` default 6. |
| `PATCH /events/:id` | organizer (owner) | any of the create fields | 200 `Event` | Not allowed when `completed`. `totalSeats` cannot go below seats already sold. Changing `totalSeats` also adjusts `availableSeats` by the same difference. Existing orders keep their price. |
| `DELETE /events/:id` | organizer (owner) or admin | | 204 | 409 `CONFLICT` if the event has any `paid` order. Otherwise pending orders are cancelled and the event deleted. |
| `PATCH /events/:id/complete` | organizer (owner) | | 200 `Event` | `approved → completed` only. |
| `GET /organizer/events` | organizer | `q, status, sort, page, limit` | 200 list of own `Event` (all statuses) | |
| `GET /organizer/events/:id/orders` | organizer (owner of event) | `status, page, limit` | 200 list of `Order` with `user` | |

## Orders and payments

| Method + path | Access | Body / query | Success | Notes |
|---|---|---|---|---|
| `POST /orders` | attendee | `{ eventId, quantity }` | 201 `{ order, checkoutUrl }` | Event must be `approved` and in the future. `quantity` 1..`maxPerOrder`. Reserves seats atomically, creates a `pending` order and a Stripe Checkout Session. 409 `NOT_ENOUGH_SEATS` if not enough seats. Price and total come from the database, never from the client. |
| `GET /orders/my` | attendee | `status, page, limit` | 200 list of `Order` | Newest first. |
| `GET /orders/:id` | owner, organizer of that event, or admin | | 200 `Order` | 404 for anyone else. |
| `PATCH /orders/:id/cancel` | attendee (owner) | | 200 `Order` | Only `pending → cancelled`. Releases the seats once. Paid orders cannot be cancelled (409 `INVALID_STATE`). |
| `DELETE /orders/:id` | attendee (owner) | | 204 | Only `cancelled` or `expired` orders. Removes it from history. |
| `POST /payments/confirm` | attendee (owner of order) | `{ sessionId }` | 200 `{ order }` | Server asks Stripe for the session, checks it is paid, belongs to this user's order, then marks the order `paid` and creates `ticketCodes`. Safe to call twice (returns the same paid order). 409 `PAYMENT_NOT_COMPLETED` if not paid. |
| `POST /payments/webhook` | Stripe only | raw body | 200 | Optional bonus. Signature verified with the webhook secret. Same state change as confirm. |

## Dashboard and admin

| Method + path | Access | Query | Success |
|---|---|---|---|
| `GET /dashboard/stats` | any logged-in (shape depends on role) | | 200 `Stats` (below) |
| `GET /admin/users` | admin | `q, role, status, page, limit` | 200 list of `User` |
| `PATCH /admin/users/:id/role` | admin | body `{ role }` | 200 `User`. 409 if it targets yourself or would remove the last admin. |
| `PATCH /admin/users/:id/status` | admin | body `{ status }` | 200 `User`. 409 if it targets yourself. |
| `GET /admin/events` | admin | `q, status, page, limit` | 200 list of `Event` (all statuses) |
| `PATCH /admin/events/:id/status` | admin | body `{ status: 'approved' \| 'rejected', reason? }` | 200 `Event`. Only from `pending`. `reason` required when rejecting. |
| `GET /admin/payments` | admin | `status, from, to, page, limit` | 200 list of `Order` with `user`, `event`, `stripeSessionId` |
| `GET /health` | public | | 200 `{ status: 'ok' }` |

```ts
type Stats =
 | { role: 'attendee';
     totals: { orders: number; paidOrders: number; ticketsBought: number; spentMinor: number; upcomingEvents: number };
     recentOrders: Order[] }                                   // last 5
 | { role: 'organizer';
     totals: { events: number; pendingEvents: number; approvedEvents: number; ticketsSold: number; revenueMinor: number; seatsLeft: number };
     salesByEvent: { eventId: string; title: string; ticketsSold: number; revenueMinor: number }[];
     salesByDay: { date: string; ticketsSold: number; revenueMinor: number }[] }   // last 14 days, zero-filled
 | { role: 'admin';
     totals: { users: number; attendees: number; organizers: number; admins: number; blockedUsers: number;
               events: number; pendingEvents: number; orders: number; paidOrders: number; revenueMinor: number };
     ordersByStatus: { status: OrderStatus; count: number }[];
     revenueByDay: { date: string; revenueMinor: number }[] }                       // last 14 days, zero-filled
```

## Who can call what

| Area | attendee | organizer | admin |
|---|---|---|---|
| Browse events, event details | yes | yes | yes |
| Create / edit / complete own events | no | yes | no (admin can delete and approve) |
| Buy tickets, own orders, confirm payment | yes | no | no |
| Organizer sales and event orders | no | own events only | no |
| Users, all events, all payments, approvals | no | no | yes |

A role that is not allowed gets 403 `FORBIDDEN` even with a valid token.
A resource that exists but belongs to someone else gets 404 where revealing it would leak data, otherwise 403.
