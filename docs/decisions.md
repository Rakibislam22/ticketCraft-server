# Decisions Log

The agent asks, the owner answers in writing, the agent records the answer here.
Do not edit old rows; add a new row that supersedes. "Default" means the agent
uses it now and the owner may change it. The owner can say "use the defaults".

| ID | Decision | Default | Answer | Date |
|---|---|---|---|---|
| D1 | Payment currency in Stripe test mode. Check which currencies the account supports (BDT may not be available). | `usd`, prices stored in minor units | _default_ | |
| D2 | Database | MongoDB Atlas + Mongoose | _default_ | |
| D3 | Language | TypeScript on client and server | _default_ | |
| D4 | Reservation window for a pending order. Must satisfy Stripe's minimum session lifetime (verify in docs). | 30 minutes | _default_ | |
| D5 | Where the client stores the JWT | `localStorage` + `Authorization: Bearer` (see `05-AUTH-AND-ROLES.md`) | _default_ | |
| D6 | Google login method | Firebase Auth popup on the client, `firebase-admin` verifies the ID token on the server | _default_ | |
| D7 | Server host | Render free web service | _default_ | |
| D8 | Organizer sign-up | Anyone can register as organizer; every new event needs admin approval | _default_ | |
| D9 | Stripe webhook | Skip until R1–R5 pass and tests are green | _default_ | |
| D10 | Refunds | Out of scope; paid orders are final | _default_ | |
| D11 | Free events (`priceMinor = 0`) | Supported: order becomes `paid` immediately, no Stripe | _default_ | |
| D12 | Event details page rendering (client repo) | Server component fetch + client buy panel | _default_ | |
| D13 | UI kit and charts (client repo) | Tailwind only, no component library; Recharts for charts | _default_ | |
| D14 | Video concept | Race condition in ticket booking (fallback: JWT + role middleware) | _default_ | |
| D6-v2 | Google login method (supersedes D6) | Google OAuth 2.0 (`@react-oauth/google` on client, `google-auth-library` verifies ID token on server) | Owner | 2026-12-23 |

## Contract changes

Add one line per change: `date | version | what changed | both repos updated?`

- (none yet; current version is v1.0)
