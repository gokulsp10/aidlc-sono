---
name: aidlc-defects
description: "Fixes a filed defect, marks it fixed, and sends the story back to QA. Use for bugs and failed acceptance checks."
---

# Defects

1. Read the open defect. If reproduction, expected, or actual is missing, run `npx aidlc gate check --story <file> --phase defects` and stop with the blockers.
2. Reproduce it, then fix the product and add a regression test.
3. Mark that defect after the fix is in the tree:

```
npx aidlc story resolve --story <file> --id DEF-1 --status fixed
```

4. Clear stale QA evidence by recording the new test run only after QA re-executes it. Do not set `--tests-passed true` yourself unless you are also the QA agent in a later turn.
5. Ask QA to run the QA gate again.

Do not deploy from this skill.
