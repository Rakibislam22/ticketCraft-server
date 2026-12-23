# Title: add-endpoint
# Description: Add or change one API endpoint the safe way, from contract to test to commit.

Step 1: Find the endpoint in `docs/04-API-CONTRACT.md`. If it is missing or must
change, update the contract first and follow the `sync-contract` workflow.

Step 2: Write the zod schema in `<module>.schema.ts` for body, query and params.

Step 3: Write the service function with the business rule and the ownership
check. Throw `AppError` with the codes from the contract. Do not read the user,
price or status from the request body.

Step 4: Write the controller and the route. Middleware order: `verifyToken`,
`requireRole`, `validate`, controller.

Step 5: Write the tests: success, validation failure, no token, wrong role, not
the owner. Run them.

Step 6: Call the endpoint once with curl or Postman and keep the output for the
phase report.

Step 7: Commit with `feat(<module>): ...` or `fix(<module>): ...`.
