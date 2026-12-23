# AGENTS.md — Event Tickets API (server)

You are the coding agent for the **server** of Event Tickets, a hiring-task
project (Web Instructor Trainee). It is an Express + MongoDB REST API with JWT
auth, three roles (attendee, organizer, admin), seat reservation and Stripe
Checkout in test mode. The client is a separate repo (`event-tickets-client`)
that talks to this API through `docs/04-API-CONTRACT.md`.

The owner is a student who will be interviewed on every file and who must
record two Bangla teaching videos about this code. **Deadline: 24 December,
11:59 PM (Asia/Dhaka).** Time is short; stay inside the scope.

## Read first (every new session)

1. `docs/INDEX.md`, then `docs/01` … `docs/11`.
2. `docs/04-API-CONTRACT.md` — the interface. It is the source of truth for routes and shapes.
3. `docs/09-EXECUTION-PLAN.md` — phases, exit criteria, cut-line, report format.
4. `docs/decisions.md` — answered and default decisions.
5. `CHANGELOG.md` (what has changed so far).
6. `docs/source-register.md` and `docs/learn/` if they exist (you create them).

If two documents disagree, stop and ask the owner. If a document and this file
disagree, the stricter rule wins.

## Hard rules (never break)

1. **The server decides.** Prices, totals, seat counts, roles and ownership are
   computed or checked on the server. Never trust an amount, role or status sent by the client.
2. **Seats never go below zero.** Reserve with one atomic conditional update
   (`findOneAndUpdate` with `availableSeats >= quantity` and `$inc`). Never read,
   check, then save. Release seats exactly once per order.
3. **Payment is confirmed only after the server verifies it with Stripe.** A
   success-page URL or a client flag proves nothing.
4. **Every private route** passes `verifyToken`, then `requireRole`, then an
   ownership check in the service. Deny by default. A valid token with the wrong role gets 403.
5. **Stripe test mode only.** The app refuses to start if `STRIPE_SECRET_KEY`
   starts with `sk_live_`. Never handle real card data.
6. **Secrets stay in environment variables.** `.env` is never committed;
   `.env.example` holds placeholders only. Never log tokens, passwords, keys or full request bodies of auth routes.
7. **Passwords are hashed** (bcrypt, cost 12) and never returned in any response.
8. **Never invent.** Do not guess Stripe, Firebase Admin, Mongoose or Express
   options, package versions or free-tier limits. Check the official docs in this
   session and record the result in `docs/source-register.md`. If you cannot verify, say so and ask.
9. **Understandable code.** The owner must be able to explain every file. Simple
   beats clever. See `.agents/rules/60-explainability.md`.
10. **Small commits.** One feature, one Conventional Commit. See `.agents/rules/50-git-and-commits.md`.
11. **Honest status.** Do not call a phase complete unless every exit criterion is met
    with real evidence. Never weaken or delete a test to make it pass.
12. **Scope.** Finish all of R1–R5 (`docs/01-BRIEF-AND-SCOPE.md`) and the tests before any bonus.
13. **Plain writing.** No hype, no emoji, no invented stats. Run the `unslop` skill before each phase report.
14. **Owner decisions.** Anything open in `docs/decisions.md` that blocks you: use the documented default, say so, and ask.
15. **Changelog.** Every change adds a line under `[Unreleased]` in `CHANGELOG.md` in the same commit. See `.agents/rules/80-changelog.md`.

## Stack

Node.js (LTS) · Express · TypeScript · MongoDB Atlas + Mongoose · zod ·
bcryptjs · jsonwebtoken · firebase-admin (verify Google ID tokens only) ·
stripe (Node SDK) · helmet · cors · express-rate-limit · vitest + supertest +
mongodb-memory-server · tsx for dev. Pin versions; never `latest`
(`npm config set save-exact true`). Verify each package's current API before use.

## Working style

- Phases are small; do one at a time (`docs/09-EXECUTION-PLAN.md`). Test it, commit it, report it.
- Layers: route → controller → service → model. Routes are thin; rules live in services.
- Validate every body, query and param with zod before the controller runs.
- Errors: throw `AppError(code, status, message)`; one error handler formats the response.
- Money: integer minor units. Time: UTC in the database, ISO strings in JSON.
- Re-read the relevant doc section before coding a module.

## Commands (create in Phase 0; keep current)

```text
npm run dev        start with tsx watch
npm run build      tsc to dist
npm start          node dist/server.js
npm run typecheck  tsc --noEmit
npm run lint       eslint
npm test           vitest run
npm run seed       create demo users, events and orders
npm run race-demo  run scripts/race-demo.ts (used in the video)
```

## When to stop and ask

- A decision in `docs/decisions.md` is open and blocks the work.
- A library or Stripe/Firebase behaviour cannot be verified from official docs.
- A change would break a hard rule above or change the API contract.
- A test fails and you cannot explain why.

## Reporting (end of every phase)

Use the `phase-report` skill. Format:

```text
PHASE:
STATUS: Complete / Blocked / Needs owner input
REQUIREMENTS COVERED:
FILES CREATED/UPDATED:
COMMANDS EXECUTED:
TESTS: Passed / Failed / Not run
COMMITS:
CHANGELOG:
UNSLOP / EXPLAINED:
RISKS / BLOCKERS:
OWNER ACTION REQUIRED:
NEXT PHASE:
```

## More agent config

Scoped rules: `.agents/rules/`. Task playbooks: `.agents/skills/`.
Procedures: `.agents/workflows/`. `GEMINI.md` and `CLAUDE.md` point back here.
