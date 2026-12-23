# Title: sync-contract
# Description: Make sure the API contract is identical in the client and server repos and the code matches it.

Step 1: Ask the owner for the path of the other repo, or ask the owner to run
`diff` on the two `docs/04-API-CONTRACT.md` files and paste the result.

Step 2: If the files differ, decide which one is correct by reading the code.
Update the wrong one. Bump the version line if the interface changed.

Step 3: Follow the `api-contract-sync` skill to check routes, schemas, types and
form schemas against the contract.

Step 4: Test one changed endpoint end to end (curl or the running UI).

Step 5: Log the change under "Contract changes" in `docs/decisions.md`, add a
**Contract** line to `CHANGELOG.md`, and commit with `docs(contract): ...` in both repos.
