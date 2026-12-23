# 10 — Teaching Videos (Task 2)

Two videos, 8–12 minutes each, in Bangla with English technical terms, based on this
project. Teach as if running a live class for beginners. Screen + voice are
mandatory; facecam throughout is strongly encouraged. Tools: OBS or similar.
Submit unlisted YouTube links or Google Drive links with open view access.

## Chosen concept (default, decision D14)

**Race condition in ticket booking: why two people can buy the last seat, and how an
atomic MongoDB update fixes it.**

Why this one: it is a real rule in this project (R4.3), it has a visible bug and a
visible fix, it uses an analogy beginners get at once, and it fits in 10 minutes.
Fallback concept if it goes badly: JWT + role middleware.

Requirement mapping from the brief:

| The brief asks | Where it is covered |
|---|---|
| What the concept is and how it works | V1 sections 2–4 |
| Why it matters in real-world development | V1 section 5 |
| How and why it was used in this project | V1 section 6, V2 sections 1 and 5 |
| At least one real-life analogy | V1 section 3 (cinema counter) |
| Step-by-step coding | V2 sections 2–4 |
| Explanation of code and decisions | V2 throughout |
| How the parts work together | V2 section 5 (client button → API → DB → Stripe) |
| Common beginner mistakes | V2 section 6 |

## Video 1 — Theory (target 10 min)

| Time | Section | Content |
|---|---|---|
| 0:00 | 1. Hook | Show the live app: event with 1 seat left. "Two people press Buy at the same time. Who gets the ticket?" |
| 0:45 | 2. The problem | Draw two requests and one database row on screen. Seats = 1. Both read "1". Both think they can buy. Seats become −1 or two tickets sold. |
| 2:30 | 3. Analogy | One last cinema ticket, two counters with one shared notebook. Both clerks read "1 left" and both sell. Fix: one clerk updates the notebook in one step: "if 1 left, take it" and the second clerk sees 0. Alternative analogy: two people editing the same Google Doc line. |
| 4:00 | 4. How the fix works | Check and update must be **one atomic step** inside the database. Show the filter `availableSeats >= quantity` and `$inc` in words, no code yet. |
| 6:00 | 5. Why it matters | Flash sales, flights, exam seats, bank balance, stock. Bugs that appear only under load and are hard to reproduce. |
| 7:30 | 6. In this project | Show the order flow diagram: reserve seats → pending order → Stripe → confirm. Why reserve before payment. What happens if the user never pays (expiry). |
| 9:00 | 7. Recap | Three sentences. "Next video: we code it." |

## Video 2 — Hands-on (target 10–11 min)

| Time | Section | Content |
|---|---|---|
| 0:00 | 1. Recap + goal | One sentence of V1. Show the `orders.service.ts` file we will build. |
| 0:40 | 2. The wrong code | Write or show the read → check → save version. Explain each line. Say plainly: "this looks fine, and it is wrong". |
| 2:30 | 3. Prove the bug | Run `npm run race-demo`. 20 parallel buyers, 5 seats. Show the numbers: more than 5 succeeded, seats negative or wrong. Explain `Promise.all` in one sentence. |
| 4:30 | 4. The fix | Replace with `findOneAndUpdate` + filter + `$inc`. Explain `{ new: true }` and why `null` means "not enough seats". Throw the 409 error. |
| 6:00 | 5. Run again + how it connects | Same demo: exactly 5 succeed, seats 0. Then show the flow: React button → `POST /orders` → service → MongoDB → Stripe → `confirm`. Show the test file `seat-race.test.ts` passing. |
| 8:00 | 6. Beginner mistakes | (1) read-check-save. (2) checking only in the frontend ("button disabled"). (3) decrementing seats after payment instead of before. (4) never releasing seats when payment is abandoned. (5) trusting price/quantity from the client. |
| 9:30 | 7. Wrap up | What to remember. What to try: change `maxPerOrder`, break the filter and watch the test fail. |

## What to prepare (the agent helps with items 1–3)

1. `scripts/race-demo.ts` and `tests/seat-race.test.ts` (skill `race-condition-demo`).
2. `docs/learn/seats.md` with a one-page cheat sheet (three numbers to show, the analogy, the five mistakes).
3. A clean demo database state: one event with 5 seats, reset script or the demo script resets it.
4. A simple whiteboard slide or drawing for V1 sections 2–4 (hand drawing in any tool is fine; no fancy slides needed).
5. Editor font size 18–20, terminal font large, dark theme with high contrast, notifications off.

## Recording checklist

- Language: Bangla. Keep code, file names and terms (`race condition`, `atomic`, `middleware`, `endpoint`) in English.
- Face camera on for the whole video if you can. Audio matters more than video quality; do a 20-second test recording first.
- 8–12 minutes each. Under 8 or over 12 can be marked down. Aim for 9:30–11:00.
- Do not read a script. Use the outline above as bullets on a second screen or paper. Speak slowly. Pause after each key idea.
- Show your own code and your own project only. Do not reuse videos or tutorial code.
- Warm the server (`/api/health`) before recording. Have the live app, the editor, the terminal and the Stripe test page ready in tabs.
- If you make a small mistake, correct it on camera. Real teaching is fine. Re-record only if a section is unusable.
- Upload as **Unlisted** on YouTube, or a Google Drive file shared as "Anyone with the link can view". Open the link in a private window to check.

## Be ready for follow-up questions

1. Why not just disable the button on the client?
2. What does `findOneAndUpdate` do that `find` then `save` does not?
3. What if two requests arrive at exactly the same time? (MongoDB serialises writes to one document.)
4. Why reserve seats before payment? What if the user never pays?
5. Would this work with several server instances? (Yes: the atomicity is in the database, not in Node.)
6. When would you use a transaction or a lock instead?

## Language tip

Write your notes in Bangla-English mix, exactly how you would speak. The `unslop`
skill applies to the notes too: no textbook phrases you would never say aloud.
