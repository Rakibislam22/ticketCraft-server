---
name: race-condition-demo
description: Use when building or running the seat race-condition test and the demo script used in the two teaching videos. Produces a test that proves no overselling and a script that shows the bug (unsafe version) and the fix (atomic version) side by side.
---

# Race condition demo

## Goal
The owner teaches "race condition in ticket booking" in two videos.
This skill makes sure the project contains (1) a real test that proves the fix and
(2) a runnable script that shows the bug first, so the owner does not have to invent a demo while recording.

## Files to create
- `tests/seat-race.test.ts` — the real test (must pass in CI and locally).
- `scripts/race-demo.ts` — the video demo. `npm run race-demo`.
- `src/modules/orders/unsafe-reserve.demo.ts` — the **intentionally wrong** read-check-save version, used **only** by the demo script. Top comment: "Wrong on purpose. Shown in the video. Never imported by the app."

## The two versions

Unsafe (for the demo only):
```ts
const event = await Event.findById(eventId);
if (event.availableSeats >= quantity) {
  event.availableSeats -= quantity;   // two requests can both pass the check
  await event.save();
}
```

Safe (the real code in `orders.service.ts`):
```ts
const event = await Event.findOneAndUpdate(
  { _id: eventId, status: 'approved', availableSeats: { $gte: quantity } },
  { $inc: { availableSeats: -quantity } },
  { new: true }
);
if (!event) throw new AppError('NOT_ENOUGH_SEATS', 409, 'Not enough seats left.');
```

## Steps
1. Build `tests/seat-race.test.ts` per `.agents/rules/40-testing.md` item 1. Use `Promise.all` with 20 calls.
   Assert: successes = 5, failures = 15 with code `NOT_ENOUGH_SEATS`, final `availableSeats` = 0, and the sum of `quantity` of `pending` orders = 5.
2. Build `scripts/race-demo.ts`:
   - Connect to the dev database (never production). Create a demo event with `totalSeats = 5` (or 1 for a simpler story).
   - Run **unsafe** with 20 parallel buyers. Print: seats before, how many "succeeded", seats after. The unsafe run should oversell
     (for example seats go negative or more than 5 "succeed"). If it does not reproduce, add a small `await sleep(10)` between the check and the save **inside the unsafe demo function only**, and say so in the video: "a slow network or a busy server makes this window bigger".
   - Reset the event. Run **safe** with the same 20 buyers. Print the same three numbers. Expected: 5 succeeded, seats 0.
   - Print plain text, no colours needed, large enough to read in a recording.
3. Run both. Paste the real output into the phase report. If the unsafe version does not show the bug, say so; do not fake output.
4. Write `docs/learn/seats.md` using `explain-for-interview`, plus a 10-line "video cheat sheet" at the bottom: the three numbers to show, the analogy, the two mistakes.

## Constraints
- The unsafe code never runs inside the API server and is never exported through `src/modules/orders/index`.
- The script refuses to run when `NODE_ENV=production`.
- Keep the script under 80 lines so it can be read on screen.
