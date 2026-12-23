---
name: phase-report
description: Use when finishing or pausing an implementation phase, or when the owner asks for status. Produces the phase report and checks the exit criteria honestly, with real evidence.
---

# Phase report

## Goal
Give the owner an honest, checkable report for the current phase from
`docs/09-EXECUTION-PLAN.md`.

## Steps
1. Copy the phase's exit criteria into a checklist.
2. For each criterion, run it or cite real evidence (command output, test name,
   curl result, screenshot). Mark **Met / Not met / Not run**.
3. List files created or changed (`git status`, `git diff --stat`).
4. List the exact commands you ran.
5. Test summary: Passed, Failed, Not run (name them). Paste real output for failures.
6. List requirement IDs (R1.1 …) now covered, and the ones still open.
7. List open owner decisions from `docs/decisions.md` that this phase touched.
8. Confirm commits: one per feature, Conventional Commit messages. Show `git log --oneline -n 10`.
9. Confirm `unslop` and `explain-for-interview` were done for this phase, and that
   `CHANGELOG.md` has entries for it (list them).
10. Set STATUS to **Complete** only if every criterion is Met.
11. Save as `docs/reports/phase-<n>.md` and print it.

## Output format
```text
PHASE:
STATUS: Complete / Blocked / Needs owner input
REQUIREMENTS COVERED: (R-ids)
FILES CREATED/UPDATED:
COMMANDS EXECUTED:
TESTS: Passed / Failed / Not run
COMMITS: (git log --oneline)
CHANGELOG: entries added / missing
UNSLOP / EXPLAINED: yes / no
RISKS / BLOCKERS:
OWNER ACTION REQUIRED:
NEXT PHASE:
```

## Constraints
- Never mark an unmet criterion as met. Never hide a failing test.
- No secrets in the report.
- Time is short: keep the report under one screen.
