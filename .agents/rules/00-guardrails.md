# Guardrails (always on)

Applies to every task in this repository.

## Trust boundaries
- The client is untrusted. Never accept price, total, seats, role, status, `userId` or `organizerId` from a request body when the server can derive it.
- Take the acting user from the verified token (`req.user`), not from the body or URL.
- Never return `passwordHash`, Stripe secrets, or other users' emails to roles that should not see them.

## Secrets and configuration
- Read `process.env` only in `src/config/env.ts`. Validate with zod at startup and fail fast with a clear message that names the missing variable but never prints its value.
- `JWT_SECRET` must be at least 32 characters.
- Refuse to start if `STRIPE_SECRET_KEY` starts with `sk_live_`.
- `.env`, service-account JSON and keys are in `.gitignore` before the first commit.
- Never log tokens, passwords, Stripe keys, Firebase private keys or `Authorization` headers.

## Verification before claiming
- Do not state that a library option, Stripe parameter, Firebase Admin call or hosting limit exists unless you checked the official docs in this session. Record it in `docs/source-register.md` (name, what you rely on, URL, date).
- Do not say "tested" without running the test. Show the command and the real output.

## Safety defaults
- Deny by default on authorisation.
- No destructive commands (dropping collections, `rm -rf` outside `dist`, force-push) without owner approval. The seed script may clear only collections it owns, and only when `NODE_ENV` is not `production`.
- No weakening, skipping or deleting tests to get green.
- Demo data only. No real names, emails, phone numbers or card data.

## Scans to run before each phase report
```bash
grep -rnE "console\.log|debugger" src
grep -rnE "sk_(live|test)_|whsec_|BEGIN PRIVATE KEY" . --include="*" --exclude-dir=node_modules --exclude-dir=.git --exclude=.env
```
