# Title: update-changelog
# Description: Add the correct CHANGELOG.md entry (and decision record) for the change you just made.

Step 1: Review your change with `git diff --stat` and note every user-visible,
API, schema, config, security, docs or process effect.

Step 2: Use the `changelog-entry` skill to pick the category and write one
plain-language line per change under `[Unreleased]` in `CHANGELOG.md`.

Step 3: If the API contract changed, add the line to "Contract changes" in
`docs/decisions.md`, bump the contract version, and update the other repo
(`sync-contract` workflow).

Step 4: If an owner decision was answered, add a row to `docs/decisions.md` and a
**Decisions** line in the changelog.

Step 5: If the change touches auth, payment confirmation, seat reservation,
`AGENTS.md` or `.agents/**`, end the line with `(needs owner review)`.

Step 6: Confirm no secrets, personal data or card data appear in the entry.
