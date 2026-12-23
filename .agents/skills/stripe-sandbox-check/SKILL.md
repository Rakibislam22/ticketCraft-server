---
name: stripe-sandbox-check
description: Use before writing or changing code that calls Stripe (Checkout Session creation, session retrieval, expiry, webhook) or Firebase Admin. Verifies parameters against official docs, records them, and tests the flow with Stripe's test card.
---

# Stripe and Firebase sandbox check

## Goal
No payment or auth-provider parameter enters the code from memory.

## Steps
1. List exactly what you need to know. Typical questions:
   - Checkout Session create: which parameters for `mode: 'payment'`, `line_items` with `price_data`, `success_url` with the session-id placeholder, `cancel_url`, `client_reference_id`, `metadata`, `expires_at` (allowed range).
   - Which currencies the test account can charge (default USD; see decision D1). Minimum charge amount for that currency.
   - Retrieve session: field names for `payment_status`, `amount_total`, `currency`, `client_reference_id`.
   - Expire a session: method name and when it is allowed.
   - Webhook (only if built): `constructEvent` with the **raw** body, the event type for a completed checkout.
   - Firebase Admin: how to initialise with a service account from env vars (private key newline handling) and `verifyIdToken`.
2. Open the official docs (stripe.com/docs, firebase.google.com/docs) and read the relevant page. Do not rely on blog posts.
3. Append one entry per item to `docs/source-register.md`:
   `Item | What we rely on | Doc URL | Date checked | Status (Verified / Unknown)`.
4. Implement behind `src/lib/stripe.ts` or `src/lib/firebase-admin.ts` only.
5. Test the flow with Stripe's documented test card (look up the current test card numbers in Stripe's testing page and write them in the README):
   create order → open `checkoutUrl` → pay → land on the client success page → `confirm` → order is `paid` with tickets.
   Also test: close the tab and resume payment; let an order expire; pay after expiry (expect 409 and a log line).
6. Report what was Verified, what stayed Unknown, and what the owner must do in the Stripe dashboard (create test API keys, optionally a webhook endpoint).

## Constraints
- Do not sign in to Stripe or Firebase yourself. Ask the owner for keys; they paste them into `.env`, never into the chat.
- If a fact cannot be verified, stop at the wrapper and ask.
