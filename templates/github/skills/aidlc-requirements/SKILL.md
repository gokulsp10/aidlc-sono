---
name: aidlc-requirements
description: "Turns a problem statement into an AIDLC story and runs the intake gate. Use when gathering requirements or starting a feature."
---

# Requirements

1. Identify the problem, the user, and the outcome. Ask only for what is missing.
2. Create the story:

```
npx aidlc story new --title "<short title>"
```

3. Record the intake fields:

```
npx aidlc story set --story <file> --problem "<who has what problem>" --user "<role>"
```

Repeat `--user` for each distinct user.

4. Run:

```
npx aidlc gate check --story <file> --phase intake
```

Stop when it passes. Do not write acceptance criteria here unless the user already supplied them. Do not change application code.
