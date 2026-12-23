# Git and commits (always on)

The brief asks for a meaningful commit history, not one giant commit.
Reviewers read `git log`.

- Commit after **every working feature or fix**, not at the end of the day.
  Aim for 25–50 commits per repo over the project.
- Conventional Commits: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `style`.
  Format: `type(scope): imperative summary`, 72 characters or less.
  Examples: `feat(auth): add register and login with bcrypt`,
  `fix(orders): release seats once when an order expires`,
  `test(orders): 20 parallel buyers cannot oversell 5 seats`.
- One concern per commit. Do not mix a refactor with a feature.
- Every commit that changes behaviour also adds its line to `CHANGELOG.md` (see `80-changelog.md`).
- No emoji, no "wip", no "update", no "final", no "fix bug".
- Put the requirement ID in the body when useful (`R4.3`).
- Branching: work on `main` is acceptable for a one-person 36-hour task, but only
  when the tests pass. If you use branches, name them `feat/<topic>` and merge fast.
- Never commit: `.env`, service-account JSON, Stripe keys, `node_modules`,
  `.next`, `dist`, coverage output, screenshots of secrets.
- Before the first commit, check that `.gitignore` covers the items above.
- After the final push, check on github.com in a private window that both repos are public and the history shows.
- The owner pushes. Do not run `git push --force`, `git reset --hard` on shared work, or rewrite history without asking.
