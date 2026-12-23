# Event Tickets API (server) — Documentation Index

Project documentation for the coding agent. The project is the **server** half of a
hiring-task app (Web Instructor Trainee). Deadline: 24 December, 11:59 PM (Asia/Dhaka).

## Read in this order

1. [Brief and scope](01-BRIEF-AND-SCOPE.md) (identical in the client repo)
2. [Architecture](02-ARCHITECTURE.md)
3. [Database](03-DATABASE.md)
4. [API contract](04-API-CONTRACT.md) (identical in the client repo)
5. [Auth and roles](05-AUTH-AND-ROLES.md)
6. [Seats, orders and payments](06-SEATS-AND-PAYMENTS.md)
7. [Environment and deployment](07-ENV-AND-DEPLOYMENT.md)
8. [Testing](08-TESTING.md)
9. [Execution plan](09-EXECUTION-PLAN.md)
10. [Teaching videos](10-VIDEO-PLAN.md)
11. [Submission checklist](11-SUBMISSION-CHECKLIST.md) (identical in the client repo)

Also: [Decisions log](decisions.md) and the root `CHANGELOG.md`.

The agent creates these as it works: `source-register.md` (verified external facts),
`learn/` (study notes for the owner), `reports/` (phase reports).

## Implementation rules in one list

- The server decides prices, totals, seats, roles. The client is not trusted.
- Seats are reserved with one atomic update. A payment counts only after the server verifies it with Stripe.
- Every private route: `verifyToken`, `requireRole`, ownership check. Stripe test mode only.
- Do not invent library or Stripe behaviour; verify and record it.
- The owner must be able to explain every file. Simple code, small commits, teach after each phase.
