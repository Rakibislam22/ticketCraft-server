# Title: finish-phase
# Description: Verify a phase against its exit criteria, clean up, teach the owner, and report.

Step 1: Run typecheck, lint, tests and the build. Capture the real output.

Step 2: Run the guardrail scans from `.agents/rules/00-guardrails.md`
(secrets, `console.log`, live Stripe key refusal, unprotected private routes).

Step 3: Check every endpoint or page you added against `docs/04-API-CONTRACT.md`.
Use the `api-contract-sync` skill if anything changed.

Step 4: Run the `unslop` skill on every file you changed.

Step 5: Run the `explain-for-interview` skill: write `docs/learn/<module>.md`
and quiz the owner with three questions.

Step 6: Make sure the work is committed in small Conventional Commits and every
change has its `CHANGELOG.md` line (`update-changelog` workflow).

Step 7: Use the `phase-report` skill to produce `docs/reports/phase-<n>.md`.
If any criterion is not met, set STATUS to Blocked or Needs owner input and do
not start the next phase.
