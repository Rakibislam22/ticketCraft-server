# 03 — Database (MongoDB, Mongoose)

Three collections. CRUD requirement R3.1 is met by `events` and `orders`.

## users

| Field | Type | Rules |
|---|---|---|
| `name` | string | 2–60 chars, trimmed |
| `email` | string | lowercase, unique index |
| `passwordHash` | string | `select: false`; absent for Google-only accounts |
| `role` | `attendee \| organizer \| admin` | default `attendee` |
| `status` | `active \| blocked` | default `active` |
| `photoUrl` | string \| null | |
| `authProvider` | `password \| google` | |
| `createdAt`, `updatedAt` | Date | timestamps |

`toJSON` removes `passwordHash` and `__v` and maps `_id` → `id`.

## events

| Field | Type | Rules |
|---|---|---|
| `title` | string | 3–120 |
| `description` | string | 10–5000 |
| `category` | enum | see contract |
| `venue`, `city` | string | 2–120 |
| `startsAt` | Date | must be in the future when created |
| `imageUrl` | string \| null | http(s) URL |
| `priceMinor` | int | `>= 0` |
| `currency` | string | from config (default decision D1) |
| `totalSeats` | int | 1–100000 |
| `availableSeats` | int | `0 <= availableSeats <= totalSeats` |
| `maxPerOrder` | int | default 6, 1–20 |
| `status` | enum | `pending` (default), `approved`, `rejected`, `completed` |
| `rejectionReason` | string \| null | set when rejected |
| `organizerId` | ObjectId → users | indexed |

Indexes:
- `{ status: 1, startsAt: 1 }` for the public listing.
- `{ organizerId: 1, createdAt: -1 }` for "my events".
- `{ category: 1, city: 1 }` for filters.
- Title/venue/city search uses a case-insensitive escaped regex. A text index is an optional upgrade; regex is easier to explain.

## orders

| Field | Type | Rules |
|---|---|---|
| `userId` | ObjectId → users | indexed (attendee who bought) |
| `eventId` | ObjectId → events | indexed |
| `quantity` | int | 1..`maxPerOrder` |
| `unitPriceMinor` | int | **snapshot** of the event price at purchase |
| `totalMinor` | int | `unitPriceMinor × quantity` |
| `currency` | string | snapshot |
| `status` | enum | `pending`, `paid`, `cancelled`, `expired` |
| `paymentStatus` | enum | `unpaid` (default), `paid` |
| `expiresAt` | Date \| null | set while pending |
| `paidAt` | Date \| null | |
| `ticketCodes` | string[] | empty until paid; length = quantity |
| `stripeSessionId` | string | unique, sparse |
| `checkoutUrl` | string | stored so the user can resume payment |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `{ userId: 1, createdAt: -1 }`, `{ eventId: 1, status: 1 }`, `{ status: 1, expiresAt: 1 }` (expiry job), unique sparse `{ stripeSessionId: 1 }`.

`GET` responses for orders embed a small `event` summary (and `user` for organizer/admin) using `populate` with explicit field lists.

## Invariants (tests check these)

1. `availableSeats` is never negative and never above `totalSeats`.
2. `totalSeats − availableSeats` equals the sum of `quantity` of orders in `pending` or `paid` for that event.
3. A `paid` order has `paymentStatus = 'paid'`, a `paidAt`, and `ticketCodes.length === quantity`.
4. An order changes state only through a conditional update from its expected current state.

## Seed data (demo only)

`npm run seed` creates:
- 1 admin, 2 organizers, 3 attendees (known demo passwords printed once to the console, also listed in the README test-login table).
- About 12 events with realistic Bangladeshi venues and cities (Dhaka, Chattogram, Sylhet, Rajshahi), mixed categories and prices, most `approved`, two `pending`, one `rejected`, one past `completed`.
- A few orders in `paid`, `cancelled` and `expired` states so dashboards show data.
- Event images are optional; the client shows a placeholder when `imageUrl` is null. Do not invent image URLs.
- Seed clears and refills **only** when `NODE_ENV !== 'production'` or when `--force` is passed by the owner.
