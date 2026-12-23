---
name: explain-for-interview
description: Use at the end of every module or phase in this repo. Teaches the owner what was built so they can explain every file, function and decision in the interview, and quizzes them before the phase is marked complete.
---

# Explain for interview

## Goal
The hiring brief says: "we will open your code and ask you to explain any file,
function or decision." This skill turns each finished module into study material
and checks that the owner understood it. The owner is a CS student comfortable
with MERN, not a beginner. Explain in simple English. Add a short Bangla line
for the hardest idea in each note if it helps. Keep technical terms in English.

## Steps
1. Pick the module just finished (for example `orders`, `auth`, `events-listing`).
2. Create `docs/learn/<module>.md` with exactly these sections:
   - **What it does** — two sentences.
   - **Request or screen flow** — numbered steps from the first click or request to the database or UI result, with file names.
   - **File by file** — for each file: what it is for, and the one decision inside it that someone could question.
   - **Why this way** — the alternative you did not pick and why (for example "atomic `findOneAndUpdate` instead of read-then-save").
   - **Likely interview questions** — five questions with short answers.
   - **If they change the requirement** — two "what if" drills (for example "what if two users buy at the same time?").
3. Add any new term to `docs/learn/glossary.md` (one line each).
4. **Quiz the owner.** Ask three questions in the chat, one at a time, about the
   code you just wrote. Wait for the answer. Correct it kindly and show the file
   and line. Do not mark the phase complete until the owner has answered all three,
   or the owner says to skip.
5. If the owner cannot explain something, simplify the code instead of adding a longer explanation.

## Rules
- Describe only what the code really does. Run or read it first. No guessing.
- Link to the real file paths and function names.
- Keep each note under about 120 lines.
- Run the `unslop` skill on the note.
- These notes are for the owner. Do not add them to the README or the submission.
