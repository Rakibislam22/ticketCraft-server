# 11 — Submission Checklist (shared by client and server; both repos must pass)

Deadline: **24 December, 11:59 PM**. Aim for 9:00 PM. Links without view access are not reviewed.
Submission form: https://forms.gle/TJHksQKY38cZ6DxW7

## What the form needs

1. Client live link
2. Server live link
3. Client GitHub repo link (public)
4. Server GitHub repo link (public)
5. Test login details for each role (attendee, organizer, admin)
6. Topic and roles in one line: "Event Tickets: Attendee, Organizer, Admin."
7. Video 1 link (unlisted YouTube or open Drive)
8. Video 2 link (unlisted YouTube or open Drive)

## Checks (mark Pass / Fail with evidence; test the **live** site)

**Roles and dashboards (R1)**
- [ ] Attendee, organizer and admin each land on a different dashboard with a different menu.
- [ ] Each dashboard shows real data and a stats overview.
- [ ] Admin can list users, change a role, block a user. A blocked user cannot use the app.

**Auth (R2)**
- [ ] Register and login with email and password work.
- [ ] Google login works on the live domain (Firebase authorised domain includes the Vercel domain).
- [ ] A private API without a token returns 401. A valid token with the wrong role returns 403.
- [ ] Visiting a private page while logged out redirects to login, then back to that page after login.
- [ ] README explains where the token is stored and why.

**CRUD and listing (R3)**
- [ ] Organizer creates, edits and deletes own events. Cannot touch another organizer's event.
- [ ] Attendee can view and cancel own pending orders and delete cancelled ones.
- [ ] Events page: search, filter, sort and pagination run on the server (check the network tab).
- [ ] Invalid input shows errors in the form and the server also rejects it (try with curl).

**Checkout (R4)**
- [ ] Browse → details → buy → Stripe test payment → success page shows tickets → order is `paid` in history.
- [ ] Seats on the event page go down after purchase.
- [ ] Two buyers for the last seat: one gets "not enough seats" (the race test shows this).
- [ ] Abandoned payment: order expires and seats return.
- [ ] Admin sees all payments.

**UI and code (R5)**
- [ ] Works at 360 px, 768 px and desktop widths. Loading, empty and error states exist.
- [ ] Reload `/dashboard/...` on the live site: the page loads, no 404 or blank screen.
- [ ] Both repos are public. `git log` shows many meaningful commits.
- [ ] No secrets in the repo or its history (`pre-submit` workflow, step 5).
- [ ] `CHANGELOG.md` has entries for every feature and a final `[1.0.0]` release section.
- [ ] README has: problem, roles, features, stack, live links, test logins, token explanation, one design decision.
- [ ] Server was warmed up (`/api/health`) just before the final check.

**Videos (Task 2)**
- [ ] Both are 8–12 minutes, in Bangla, screen + voice (+ facecam).
- [ ] Both are based on this project. Video 2 continues the concept of Video 1.
- [ ] Links open in a private browser window.

## Interview readiness

- [ ] Owner can explain each file in `docs/learn/` without reading it.
- [ ] Owner can answer the six follow-up questions in `10-VIDEO-PLAN.md`.
- [ ] Owner knows where the token is stored, why, and what the trade-off is.
