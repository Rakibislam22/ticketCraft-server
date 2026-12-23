# Explainability (always on)

The owner must be able to explain every file in a live interview and in two
teaching videos. Write code for that reader.

- Choose the simple version. If there is a one-line library call and a clever
  pattern, use the library call.
- No generic base classes, no dependency-injection frameworks, no decorators,
  no code generation, no monorepo tooling, no state-management library beyond
  what `docs/02-ARCHITECTURE.md` lists.
- One responsibility per file. Names say what the file does
  (`orders.service.ts`, `verify-token.ts`).
- When you use a library feature the owner may not know (for example
  `findOneAndUpdate` with a filter and `$inc`, `zod` refinements, Stripe
  `expires_at`), add a one-line entry to `docs/learn/glossary.md`.
- Add a comment only where the reason is not obvious: a business rule, a security
  decision, a trap. Say why, not what.
- After each module, run the `explain-for-interview` skill and quiz the owner.
- If the owner asks "why did you do it this way?", answer from the code and the docs,
  and offer a simpler version if one exists.
- Never paste large generated blocks you have not read. Read what you write.
- If you are unsure how a library behaves, check the official docs in this session
  (see the guardrails) instead of guessing.
