# Title: pre-submit
# Description: Final check of this repo against the hiring brief before the owner submits the form.

Step 1: Open `docs/11-SUBMISSION-CHECKLIST.md` and go through it line by line.
Mark each item Pass / Fail / Not checked, with evidence.

Step 2: Check the live deployment, not localhost. Use the owner's deployed URLs.
Test all three roles. Reload a private route and confirm it does not break.

Step 3: Run the `readme-writer` skill checklist against the README. Run the
README's "Run locally" commands from a fresh clone if time allows.

Step 4: Run the `unslop` scan on the README and docs. Make the final release entry in
`CHANGELOG.md` (`changelog-entry` skill) and check every README feature has a line.

Step 5: Run the secret scan: `git log -p | grep -iE "sk_live|sk_test|whsec_|BEGIN PRIVATE KEY|mongodb\+srv://[^ ]*:[^ ]*@"`.
Any hit in history means the key must be rotated. Tell the owner.

Step 6: Print the list of items the owner must paste into the submission form,
filled in with the real values, and anything still failing.
