# Changelog

All notable changes to **Event Tickets API (server)** are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Dates are `YYYY-MM-DD` in `Asia/Dhaka`.

## How to write an entry

- Add the line under `[Unreleased]` in the **same commit** as the change.
- One line per change, written for a reader who did not see the code: what changed and the effect.
- Categories: **Added**, **Changed**, **Fixed**, **Removed**, **Security**, **Breaking**,
  **Contract** (API contract change; the client repo gets the same line), **Decisions**, **Docs**.
- Add the requirement ID when it applies, for example `(R4.3)`.
- Never put secrets, tokens, real emails or card data in an entry.
- Before submission: rename `[Unreleased]` to `[1.0.0] — YYYY-MM-DD` and start a new empty `[Unreleased]`.

---

## [Unreleased]

### Added
- Agent setup for the server: `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, rules, skills (including `unslop`), workflows and docs `01`–`11`.
- API contract v1.0 in `docs/04-API-CONTRACT.md`, shared with the client repo.

### Decisions
- Defaults D1–D14 proposed in `docs/decisions.md`; none confirmed by the owner yet.
