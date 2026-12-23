# 01 — Brief and Scope (shared by client and server)

This file is identical in both repositories. Change it in both or in neither.

## What this is

A hiring task for a **Web Instructor Trainee** role. Two parts:

- **Task 1:** a full-stack web app. Topic chosen by the owner: **Event Tickets**
  (roles: Attendee, Organizer, Admin; flow: buy tickets, available seats go down).
- **Task 2:** two teaching videos (8–12 min each, Bangla with English technical
  terms) based on this project. See `10-VIDEO-PLAN.md` in the server repo.

**Deadline: 24 December, 11:59 PM (Asia/Dhaka).** Submit through the form named
in `11-SUBMISSION-CHECKLIST.md`. Target: submit by 21:00 on 24 December.

## The one rule that outranks the rest

The owner will be interviewed on this code. Reviewers open any file and ask
"why is this here?". Every line you write must be something the owner can
explain in plain words. Prefer boring and obvious over clever. After each
phase, teach the owner what you built (see `.agents/skills/explain-for-interview`).

AI tools are allowed by the brief. Copied projects, reused videos and group
work are disqualified.

## Stack (fixed by the brief, details chosen in `decisions.md`)

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Backend | Node.js + Express, TypeScript |
| Database | MongoDB (Atlas) with Mongoose |
| Payment | Stripe Checkout, test mode only |
| Auth | Email + password (bcrypt) and Google login; server-issued JWT |
| Deploy | Client on Vercel, server on Render (or similar), both live |

## Mandatory requirements, with IDs

Use these IDs in phase reports and commit bodies.

**R1 Roles and dashboards**
- R1.1 Three roles: `attendee`, `organizer`, `admin`, each with different permissions.
- R1.2 After login each role lands on its own dashboard with its own menu and data.
- R1.3 Dashboards show real database data, including at least one stats overview.
- R1.4 Admin can view all users, change a user's role, and block a user.

**R2 Authentication and JWT**
- R2.1 Email + password registration and login.
- R2.2 Google login.
- R2.3 Server issues a JWT on login.
- R2.4 Middleware verifies the JWT on every private API.
- R2.5 Role middleware blocks calls outside a user's role, even with a valid token.
- R2.6 Frontend private routes, with a redirect back to the intended page after login.
- R2.7 Secrets in environment variables. README explains where the token is stored and why.

**R3 CRUD**
- R3.1 Full create/read/update/delete on at least two collections (here: `events` and `orders`).
- R3.2 Users edit or delete only their own data; the server checks ownership.
- R3.3 Main listing page has server-side search, filter, sort and pagination.
- R3.4 Input validated on both client and server.

**R4 Checkout flow**
- R4.1 Browse → details page → buy → pay online → saved in the database.
- R4.2 Stripe sandbox payment, verified on the server before the order is confirmed.
- R4.3 Status flow handled by the right role, with at least one business rule enforced
  on the server (here: seats never go below zero; no overselling).
- R4.4 Users see order history with payment status; admin sees all payments.

**R5 UI, deployment, code**
- R5.1 Responsive on mobile, tablet, desktop, with loading, empty and error states.
- R5.2 Client and server both live. Reloading a private route on the live site must not break.
- R5.3 Public GitHub repos for client and server with a meaningful commit history.
- R5.4 README: problem, roles, features, tech stack, live links, admin login, and one
  design decision with the reason.

## Scope decisions (so nobody builds too much)

In scope:
- Events with seat counts, ticket purchase through Stripe Checkout, order history,
  organizer sales view, admin control of users, events and payments.
- Event approval by admin (`pending → approved/rejected`).
- Reservation window: seats are held while an order is `pending`, then released.

Out of scope unless every mandatory item is done and tested:
- Refunds. A paid order is final.
- Email notifications, image upload, seat maps, discount codes, multi-day events.
- Real-time updates.

Bonus order (cheapest and most useful first): ticket page with QR code →
Stripe webhook as a safety net → organizer check-in → email.

## Cut-line (if time runs out, drop in this order)

1. Stripe webhook. 2. Charts (keep stat tiles). 3. Profile editing page.
4. Organizer "orders for this event" page. 5. Home page extras beyond a hero and a list.

Never cut: anything in R1–R5, the seat race-condition test, the README, or the videos.

## Acceptance (what "done" means)

Every R-item above has evidence: a test name, a curl/Postman result, or a screenshot.
The live site passes `docs/11-SUBMISSION-CHECKLIST.md` for all three roles.
