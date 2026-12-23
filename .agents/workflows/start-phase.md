# Title: start-phase
# Description: Begin an implementation phase with a plan, the right docs loaded, and a clean baseline.

Step 1: Read `AGENTS.md`, `.agents/rules/00-guardrails.md` and the phase section
in `docs/09-EXECUTION-PLAN.md`. State the phase, its exit criteria, its time
budget and the requirement IDs it covers.

Step 2: Check `docs/decisions.md` for open decisions this phase needs. If one
blocks the work, ask the owner now in one short message. Otherwise say which
default you will use and continue.

Step 3: Read the doc sections for the modules you will touch, the matching
rule files in `.agents/rules/`, and the endpoints in `docs/04-API-CONTRACT.md`.

Step 4: Run the baseline (install, typecheck, lint, tests). Note anything that
was already failing.

Step 5: Write a plan of at most 15 lines: files to create or change, tests to
add, the commit sequence, risks. Show it to the owner and continue unless the
owner objects. For auth, seat reservation and payment, wait for a go-ahead.

Step 6: Implement in small commits with tests next to the code.
