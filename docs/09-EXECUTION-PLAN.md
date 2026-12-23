# 09 — Execution Plan (server)

Deadline: **24 December, 11:59 PM (Asia/Dhaka)**. Target submission: 24 December, 9:00 PM.
Start: 23 December, afternoon. About 30 working hours remain, including videos.
Phase numbers match the client plan. Finish server phase N first, then the client phase N, so the client always has a real API.

## Mandatory behaviour

1. Read `AGENTS.md`, this file, the contract and `decisions.md` before coding.
2. Do not invent Stripe, Firebase, Mongoose or Express behaviour. Verify and record in `docs/source-register.md`.
3. Commit after every feature. Use the `phase-report`, `unslop` and `explain-for-interview` skills at the end of each phase.
4. Do not claim a phase complete without evidence. Do not weaken tests.
5. Stay inside the scope in `01-BRIEF-AND-SCOPE.md`.

## Owner decisions

All have defaults in `decisions.md`. Say "use the defaults" if you do not want to decide.
Ask the owner only for secrets/accounts the agent cannot create (Atlas, Stripe, Firebase, Render).

## Phases

### Phase 0 — Setup and empty deploy (budget 45 min)
- Repo init, `.gitignore` first, TypeScript, Express app, `/api/health`, `env.ts` with validation, DB connect, error handler, scripts in `package.json`, vitest wired.
- Push to GitHub. Deploy to Render with the health endpoint. Write `.env.example`.
- Exit: `curl <live>/api/health` returns ok; `npm test` runs (even with one trivial test); first commits are clean.

### Phase 1 — Users, auth, roles (budget 2.5 h) — R1.4, R2
- Models: user. Register, login, Google login (fake Firebase in tests), `/auth/me`, `verifyToken`, `requireRole`, rate limit, `PATCH /users/me`.
- Admin: list users, change role, block/unblock, with the self and last-admin rules.
- Seed script (users first).
- Exit: tests 3, 4, 5 (admin route part), 7, 8, 16 pass; Google login verified once manually with the owner's Firebase project.

### Phase 2 — Events and listing (budget 2.5 h) — R3
- Model: event. Public listing with search, filter, sort, pagination. Details. Organizer create, update, delete, complete, own list. Admin approve/reject and list.
- Seed script (events).
- Exit: tests 6 (event part), 12 (event status part), 13, 14, 15 pass; listing responds in the contract shape.

### Phase 3 — Orders, seats, Stripe (budget 3.5 h) — R4
- Model: order. Stripe wrapper and source register. Create order with atomic reservation, resume payment (`GET /orders/:id` returns `checkoutUrl` while the order is pending), confirm, cancel, delete, expiry job, organizer event orders.
- `race-condition-demo` skill: the test and `scripts/race-demo.ts`.
- Exit: tests 1, 2, 5, 6 (order part), 9, 10, 11, 12 pass; one real Stripe test payment confirmed end to end; `npm run race-demo` shows unsafe oversell and safe result.

### Phase 4 — Stats and admin payments (budget 1.5 h) — R1.3, R4.4
- `/dashboard/stats` for each role with aggregation pipelines, `/admin/payments`.
- Exit: test 17 passes; numbers match the seed data.

### Phase 5 — Hardening and README (budget 1.5 h) — R5.4
- Review every route against the "Who can call what" table. Rate limits, CORS, helmet, error messages.
- Final seed on Atlas. README via `readme-writer`. `docs/learn/` complete.
- Exit: all 17 tests pass; scans clean; README passes the checklist; live server redeployed.

### Phase 6 — Final live check and videos (budget 5 h)
- `pre-submit` workflow with the owner and the client repo.
- Video work uses `docs/10-VIDEO-PLAN.md`. The agent helps with the outline and the demo script; the owner records.

## Suggested clock (Asia/Dhaka)

| When | What |
|---|---|
| Wed 13:00–14:00 | Phase 0 (server + client skeletons, both deployed) |
| Wed 14:00–17:00 | Server Phase 1, then client Phase 1 |
| Wed 17:30–21:00 | Server Phase 2, client Phase 2 |
| Wed 21:30–late | Server Phase 3, start client Phase 3 |
| Thu 08:00–11:00 | Finish client Phase 3, Phase 4 on both |
| Thu 11:00–13:30 | Phase 5 on both, README |
| Thu 13:30–15:00 | Live testing of all roles, fixes |
| Thu 15:00–20:00 | Record, trim, upload both videos |
| Thu 20:00–21:00 | Pre-submit check, submit |
| Thu 21:00–23:59 | Buffer only. Do not plan work here. |

## Cut-line

If Phase 3 is not done by Thursday 10:00, drop in this order: webhook, organizer event-orders endpoint,
`PATCH /users/me`, charts data (keep `totals`). Never drop the race test or the payment verification.

## Agent reporting format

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
