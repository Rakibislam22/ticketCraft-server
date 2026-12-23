---
name: unslop
description: Use before finishing any text or code you wrote in this repo (README, docs, comments, commit messages, UI copy, seed data, video notes, source files). Removes the tells of AI-generated output and leaves plain, human, specific writing and simple code.
---

# Unslop

## Goal
Make what you wrote read and look like a careful junior developer wrote it by
hand: specific, short, honest. Reviewers will read this repo and judge the owner
by it. Run this skill on every file you create or change before you report done.

## When to run
- After writing or editing a README, doc, comment block, commit message, UI string, or seed data.
- After finishing a module (as the last step before `phase-report`).
- When the owner says "this sounds like AI".

## Part A — Writing (README, docs, comments, commits, UI copy, video notes)

Cut or rewrite on sight:

1. **Filler openers and closers.** "In today's fast-paced world", "Welcome to",
   "In conclusion", "It's important to note that", "This section will explore".
   Start with the fact.
2. **Hype and empty adjectives.** seamless, robust, powerful, cutting-edge,
   game-changer, revolutionary, elevate, unlock, streamline, next-level,
   comprehensive, holistic, effortless. Replace with what it actually does
   ("Stops two buyers taking the last seat").
3. **Stock verbs.** leverage, utilize, delve, foster, harness, empower, showcase,
   navigate (as a metaphor). Use use, build, show, handle.
4. **Triplets and tidy symmetry.** "fast, secure, and scalable". Keep only the
   items you can back with a test or a number.
5. **Em dash and colon habit.** Max one em dash per paragraph. Prefer a full stop.
6. **Emoji in headings, bullets, commits, and README titles.** None. (A single
   status icon in a UI badge is fine if the text label is also there.)
7. **Comments that repeat the code.** `// import express`, `// loop over users`,
   `// this function creates an order`. Delete. Keep comments that explain
   *why* (a business rule, a trap, a link to docs).
8. **Vague claims without proof.** "Highly optimized", "production-ready",
   "enterprise-grade". Say what was measured or remove it.
9. **Invented facts.** No made-up statistics ("10K+ happy customers"), reviews,
   testimonials, company names, awards, or features that do not exist. Seed data
   must look like demo data and be labelled as demo in the README.
10. **Over-explaining the obvious** in docs, and bullet lists where one sentence works.
11. **Commit messages.** Conventional Commit, imperative, one concern:
    `feat(orders): reserve seats with an atomic update`. No "various improvements",
    no "update code", no emoji, no paragraph of marketing.

Voice for README and docs: first person is fine ("I stored the token in
localStorage because..."). Short sentences. Concrete nouns. Numbers where they exist.

Voice for video notes: spoken, not written. Bangla sentences with English
technical terms. No script to read aloud; use a bullet outline.

## Part B — Code

Remove or simplify:

1. Comments that narrate the next line; commented-out code; dead files; unused imports and exports.
2. **Abstractions nobody needs**: generic `BaseService`, `BaseRepository`,
   factories, dependency-injection containers, "utils" folders full of one-liners,
   wrappers around a single call. Three similar lines are better than a premature helper.
3. **Defensive code for impossible states** and `try/catch` that swallows the error
   or only `console.log`s it. Let errors reach the central error handler.
4. `console.log` left in code (use the logger or delete). `any` without a comment.
5. Magic numbers and strings that appear twice (give them a name, once).
6. Inconsistent naming for the same thing (`user`/`account`/`member`).
7. Files over about 250 lines or functions over about 40 lines: split by responsibility.
8. Placeholder content: `foo`, `test123`, `Lorem ipsum`, `John Doe`, `example.com` in seed data.
9. Copy-pasted blocks with tiny differences. Extract only if there are three or more.

Test: could the owner explain this file aloud in two minutes without reading it?
If not, simplify it or add the missing `docs/learn/` note.

## Part C — UI (client repo)

Avoid the default "AI template" look:

- Purple-to-blue gradient hero, glassmorphism on everything, glowing blobs.
- Emoji as icons; identical rounded cards with the same shadow everywhere.
- Headings like "Elevate your experience" or "Everything you need, all in one place".
- Fake social proof, fake counters, fake logos.

Instead: real event names and venues in Bangladesh for seed data, one accent colour,
real empty-state copy ("No events match these filters. Clear filters"), and visible
status text on every badge.

## Steps
1. List the files you created or changed (`git status`).
2. Run the scan:
   ```bash
   grep -rniE "seamless|robust|leverage|utilize|delve|cutting-edge|game-changer|elevate|unlock|streamline|holistic|comprehensive|in today's|it's important to note|welcome to" \
     README.md docs src app 2>/dev/null
   grep -rnE "console\.log|TODO|lorem|foo|bar123|John Doe" src app 2>/dev/null
   ```
3. Read each hit in context. Fix real problems. Ignore false positives
   (for example "comprehensive" inside a quoted Stripe field name).
4. Re-read each changed doc once, out loud in your head. Cut every sentence
   that does not add a fact.
5. Check commit messages you drafted against rule A11.
6. In the phase report, add one line: `UNSLOP: scanned N files, fixed M issues`.

## Constraints
- Do not remove required content: the README items the brief demands, the token
  storage explanation, the admin login, the design decision.
- Do not rewrite the owner's own words unless asked.
- Never use this skill as an excuse to delete tests or error handling.
