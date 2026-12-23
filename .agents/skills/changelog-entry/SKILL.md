---
name: changelog-entry
description: Use whenever you finish a code, API, schema, config, security, docs or process change in this repo, or when asked to prepare the final release entry. Writes correct CHANGELOG.md entries in plain language.
---

# Changelog entry

## Goal
Keep `CHANGELOG.md` accurate so the owner (and a reviewer reading the repo) can see
what changed and why without reading diffs.

## Steps
1. Look at what changed: `git diff --stat` and the diff.
2. Choose the category: Added, Changed, Fixed, Removed, Security, Breaking, Contract, Decisions, Docs
   (definitions in `.agents/rules/80-changelog.md`).
3. Write one line per change: what changed and the effect. Add the requirement ID: `(R4.3)`.
4. Put it under `## [Unreleased]` in the right `###` heading; create the heading if it is missing.
   Keep entries in the order they were made.
5. If the change touched the API contract, also add the line to "Contract changes" in `docs/decisions.md`.
6. If an owner decision was answered, add the row to `docs/decisions.md` and a **Decisions** line.
7. Run the `unslop` check on the lines you wrote.

## Final release (once, before submission)
- Rename `[Unreleased]` to `[1.0.0] — YYYY-MM-DD` (Asia/Dhaka date) and add a fresh empty `[Unreleased]` above it.
- Check that every feature in the README has an entry.

## Good and bad entries
- Good: `Seats are now reserved with one atomic update, so two buyers can no longer take the last seat (R4.3).`
- Good: `Event listing accepts minPrice, maxPrice and sort; the client filter bar uses them (R3.3, Contract v1.1).`
- Bad: `Fixed bug.` / `Updated orders.` / `Various improvements.` / anything with a key, a token or a real email.

## Constraints
- Never edit or delete entries of a past release.
- No secrets, personal data or card data.
