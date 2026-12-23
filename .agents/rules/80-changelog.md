# Changelog (always on)

Log: `CHANGELOG.md` at the repo root. Skill: `.agents/skills/changelog-entry`. Workflow: `update-changelog`.

## For every change you make
1. Add one line under `## [Unreleased]` in `CHANGELOG.md` **in the same commit** as the change.
2. Pick the category: **Added**, **Changed**, **Fixed**, **Removed**, **Security**, **Breaking**, **Contract**, **Decisions**, **Docs**.
   - **Contract**: any change to `docs/04-API-CONTRACT.md` (also bump its version and update the other repo).
   - **Breaking**: an API shape, env variable or database field change that forces the other repo or existing data to change.
   - **Security**: auth, roles, validation, secrets, CORS, rate limits.
   - **Decisions**: an answer recorded in `docs/decisions.md`.
3. Write plain language: what changed and the effect. Add the requirement ID when it applies, e.g. `(R4.3)`.
4. At the end of a phase, rename nothing; releases are only for the final submission (see the skill).

## Never
- Put secrets, tokens, real emails or card data in an entry or commit message.
- Edit or delete entries of a past release. Add a new line instead.
- Write vague lines ("fixed stuff", "updated files", "improvements"). The `unslop` skill applies.
- Mark a task done without its changelog line.

## Review flag
Changes to `AGENTS.md`, `.agents/**`, auth, payment confirmation, seat reservation or the API contract get a line that ends with `(needs owner review)`. Never treat your own approval as enough for these.
