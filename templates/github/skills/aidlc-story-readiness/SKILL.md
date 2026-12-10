---
name: aidlc-story-readiness
description: "Fills definition-of-ready fields and runs the readiness gate. Use when preparing a story for architecture or implementation."
---

# Story readiness

Update the story until the readiness gate passes.

```
npx aidlc story set --story <file> \
  --description "<what will change>" \
  --size M \
  --verification "<how a tester checks it>" \
  --criterion "<observable outcome>" \
  --criterion "<observable outcome>" \
  --out-of-scope "none" \
  --signal newApi=false
```

Repeat `--criterion` once per criterion. Repeat `--dependency` for blocking stories. Repeat `--out-of-scope` instead of leaving the list empty. Use `none` when nothing is excluded.

Set a signal to true only when the change adds an API, a data store, a security-sensitive path, or a cross-service call. The architecture gate reads those signals and `guardrails.architectureRequiredFor`.

```
npx aidlc gate check --story <file> --phase readiness
```

Do not move the phase to development in this skill.
