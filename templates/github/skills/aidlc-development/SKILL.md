---
name: aidlc-development
description: "Implements a ready story on a branch that contains the Jira key and records the branch. Use during AIDLC development."
---

# Development

1. Confirm the story is in development. If it is not, stop and ask for `npx aidlc story set --story <file> --phase development`.
2. Use a branch whose name contains the story key, such as `feature/PROJ-123-short-name`.
3. Implement the acceptance criteria and add tests that fail if those outcomes regress.
4. Record the branch:

```
npx aidlc story evidence --story <file> --branch "<branch>"
```

5. Run `npx aidlc gate check --story <file> --phase development`.
6. Follow the domain skill that matches the files you change. aidlc-lifecycle names them. aidlc-testing decides the tests. aidlc-code-review is the bar before you hand the story to QA.

Do not mark tests as passed and do not deploy. QA records test evidence.
