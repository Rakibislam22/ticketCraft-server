---
name: readme-writer
description: Use when writing or updating the README of the client or server repo. Produces a README that covers every item the hiring brief requires, in plain human language.
---

# README writer

## Goal
The brief requires a README covering: the problem, roles, features, tech stack,
live links, admin login, and one design decision with the reason. R2.7 also
requires an explanation of where the token is stored and why.

## Steps
1. Read `docs/01-BRIEF-AND-SCOPE.md`, `docs/decisions.md` and the real code. Describe only what exists.
2. Use this outline (both repos; link to the other repo near the top):
   1. **Title and one-line summary** — what it is and who it is for.
   2. **Problem** — 3–4 sentences: organizers sell tickets by hand, seats get oversold, etc. Specific, no hype.
   3. **Live links** — client URL, server URL (`/api/health`), both repos.
   4. **Test logins** — a table with role, email, password for attendee, organizer, admin.
      Stripe test card number from Stripe's testing docs. Note that the server on a free plan may take about a minute to wake up.
   5. **Roles** — what each role can do, in a table.
   6. **Features** — grouped by role, only real features.
   7. **Tech stack** — with the reason for each non-obvious choice.
   8. **Authentication** — how login works, the JWT flow, **where the token is stored and why**, and the trade-off.
   9. **Design decision** — one decision with the reason and what was given up.
      Good default for the server README: "Seats are reserved with a single atomic MongoDB update, so two buyers can never take the last seat."
      Good default for the client README: "The auth provider shows a loading state until `/auth/me` answers, so reloading a private page does not bounce the user to the login page."
   10. **Run locally** — prerequisites, env variables (names only), install, seed, start. Commands that work.
   11. **API summary** (server) or **Pages** (client) — short table, link to the contract file.
   12. **Known limitations** — honest list (no refunds, free-tier cold start, token in localStorage, and so on).
3. Seed data is demo data. Say so. No fake stats or testimonials.
4. Run the commands in "Run locally" from a clean clone before you finish.
5. Run the `unslop` skill on the README.

## Constraints
- No secrets, real keys or real card data.
- No emoji in headings. No badges wall. No generated "Contributing" or "License" boilerplate unless the owner asks.
- Keep it under about 200 lines.
