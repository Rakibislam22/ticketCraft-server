# 07 — Environment and Deployment (server)

Covers R2.7, R5.2.

## Environment variables

Defined and validated in `src/config/env.ts`. `.env.example` lists names with placeholders only.

| Name | Example / default | Notes |
|---|---|---|
| `NODE_ENV` | `development` | `production` on Render |
| `PORT` | `5000` | Render provides its own |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>/<db>` | Atlas connection string |
| `CLIENT_URL` | `http://localhost:3000` | exact origin for CORS and Stripe redirect URLs, no trailing slash |
| `JWT_SECRET` | 32+ random characters | generate with `openssl rand -base64 48` |
| `JWT_EXPIRES_IN` | `7d` | |
| `BCRYPT_COST` | `12` | |
| `STRIPE_SECRET_KEY` | `sk_test_...` | refuse `sk_live_` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | only if the webhook bonus is built |
| `PAYMENT_CURRENCY` | `usd` | decision D1 |
| `RESERVATION_MINUTES` | `30` | decision D4 |
| `FIREBASE_PROJECT_ID` | | from the Firebase project |
| `FIREBASE_CLIENT_EMAIL` | | from the service-account key |
| `FIREBASE_PRIVATE_KEY` | `"-----BEGIN PRIVATE KEY-----\n...\n"` | keep the `\n` escapes; code replaces `\\n` with real newlines |

## What the owner sets up by hand (the agent must not)

1. **MongoDB Atlas:** free cluster, a database user, network access allowing the host (Render has changing IPs; `0.0.0.0/0` is the simple option for a demo; mention it in the README as a limitation), copy the connection string into `.env`.
2. **Stripe:** account in test mode, copy the **test** secret key. Webhook secret only if building the bonus.
3. **Firebase:** a project, enable Google sign-in (Authentication), create a service account key (Project settings → Service accounts), copy the three values into env vars. The same project's web config goes to the client repo.
4. **GitHub:** public repo `event-tickets-server`.
5. **Render:** new Web Service from the repo.
   - Build command: `npm ci && npm run build`. Start command: `npm start`.
   - Environment: all variables above, with `NODE_ENV=production` and `CLIENT_URL` set to the live Vercel URL.
   - Health check path: `/api/health`.
   Check the current Render UI and free-plan behaviour before relying on this list.

## Deploy early

Deploy an empty server with `/api/health` in Phase 0, then redeploy after every phase.
Finding a build error at 10 PM on the last day is how projects fail.

## CORS

Allow only `CLIENT_URL` (and `http://localhost:3000` in development). Allowed headers include `Authorization` and `Content-Type`. Credentials are not needed (we use a Bearer header, not cookies).

## Live checks (after each deploy)

```bash
curl -s https://<server-host>/api/health
curl -s "https://<server-host>/api/events?limit=3"
```

Then log in from the live client with each role.

## Free-plan cold start

The first request after idle time can take a long time. Warm the server (open `/api/health`) before recording videos and before the final test. State this in the README.

## Seed on the live database

Run `npm run seed` once against the Atlas database from the owner's machine
(with `MONGODB_URI` pointing at it) so reviewers see data. Do not run it again after reviewers may have logged in unless the owner decides to.
