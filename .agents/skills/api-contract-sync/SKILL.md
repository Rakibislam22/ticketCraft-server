---
name: api-contract-sync
description: Use whenever an endpoint, request or response field, enum or error code is added or changed in this repo. Keeps docs/04-API-CONTRACT.md identical in the client and server repos and checks the code matches it.
---

# API contract sync

## Goal
`docs/04-API-CONTRACT.md` is the single definition of the HTTP interface.
Client and server live in separate repos, so drift is the main integration risk.

## Steps
1. Read `docs/04-API-CONTRACT.md` and find the endpoint you are touching.
2. If the contract must change, edit it **first**, bump the version line at the
   top (`v1.0` → `v1.1`) and add one line under "Contract changes" in `docs/decisions.md`.
3. Copy the file to the other repo, or ask the owner to. Both copies must be byte-identical:
   ```bash
   diff docs/04-API-CONTRACT.md ../<other-repo>/docs/04-API-CONTRACT.md
   ```
   (`<other-repo>` is the sibling folder, `event-tickets-client` or `event-tickets-server`. If you cannot see it, tell the owner to run the diff.)
4. Server: check the zod schema, the route, the controller and the response shape match
   the contract. Client: check `src/types/api.ts`, the API function and the form schema match.
5. Test with a real request (curl, Postman, or the running client), not by reading.
6. Add a **Contract** line to `CHANGELOG.md` in both repos.
7. Report: `CONTRACT: vX.Y, endpoints touched: ..., both repos updated: yes/no`.

## Constraints
- Never change a field name on one side only.
- Never add an undocumented field to a response "just in case".
- Money stays integer minor units. Dates stay ISO UTC strings.
