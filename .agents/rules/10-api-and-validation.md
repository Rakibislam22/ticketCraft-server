# API and validation rules (apply when editing `src/**`)

Docs: `docs/02-ARCHITECTURE.md`, `docs/03-DATABASE.md`, `docs/04-API-CONTRACT.md`.

## Structure
- `src/modules/<name>/` with `<name>.routes.ts`, `.controller.ts`, `.service.ts`, `.schema.ts`.
- Routes only wire middleware to a controller. Controllers read the request and send the response. **Services hold the rules** and talk to models.
- Middleware order on a private route: `verifyToken` → `requireRole(...)` → `validate(schema)` → controller.
- Keep each file under about 250 lines.

## Validation
- Every body, query and param goes through a zod schema in `validate`. Unknown keys on bodies are stripped (`.strict()` or `.strip()`, pick one and use it everywhere).
- Query numbers are coerced and bounded (`page >= 1`, `1 <= limit <= 50`).
- Search text is escaped before it goes into a regular expression (`lib/regex.ts`).
- Ids are checked with `mongoose.isValidObjectId` in the schema, so a bad id returns 400, not 500.

## Responses and errors
- Use the shapes in `docs/04-API-CONTRACT.md` exactly. Map `_id` to `id` in one place (the model `toJSON`).
- Throw `AppError(code, status, message, details?)`. One `errorHandler` turns it into `{ error: { code, message, details } }`. Unknown errors become 500 `INTERNAL` with a generic message; log the real error with the request id.
- Never send stack traces, SQL/Mongo internals or file paths to the client.
- Wrap async handlers with `asyncHandler` so rejected promises reach the error handler.

## Lists
- Server-side search, filter, sort and pagination run in the database query, never by filtering an array in memory.
- Return `{ data, meta: { page, limit, total, totalPages } }`.
- Sorting must be stable: add `_id` as a tiebreaker.

## Data
- Money is an integer in minor units. Dates are stored as `Date` (UTC).
- Use `.lean()` for read-only list queries. Select only the fields the contract returns.
- Add indexes from `docs/03-DATABASE.md`; do not rely on collection scans for listing.
- Never build a Mongo filter from raw request objects (NoSQL injection): pick fields explicitly.

## Security middleware
`helmet`, `cors` with an allow-list from `CLIENT_URL`, JSON body limit (for example 100 kb), and `express-rate-limit` on `/auth/*`.
