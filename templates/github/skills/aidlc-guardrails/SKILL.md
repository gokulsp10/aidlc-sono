---
name: aidlc-guardrails
description: "Applies AIDLC pass-fail rules for phase changes, code edits, Jira keys, and deployment. Use during any AIDLC phase."
---

# AIDLC guardrails

`npx aidlc gate check` is the pass or fail decision. Do not describe a gate as passed unless that command exited successfully.

- Change phase with `npx aidlc story set --phase`. The command checks a forward move before it writes.
- Edit application code only in development or defects.
- During QA, record evidence and file defects. Do not patch product code in that phase.
- Keep secrets out of stories, ADRs, source, and `.aidlc/aidlc.config.json`. The config stores environment variable names, not token values.
- Do not invent a Jira key. `npx aidlc story push` returns the key for a draft.
- Deploy only with `npx aidlc deploy run`. It refuses to dispatch when checks or the release gate fail.
- Lengths, ADR sizes, and blocking severities are the stricter of `.aidlc/aidlc.config.json` and the floors in `.aidlc/enterprise.json`.
- Read `workTracking.system` and `cicd.system` in that file before calling Jira, GitHub, Rally, Azure DevOps, or AWS. Use the environment variable names stored next to them.
- `aidlc init` refreshes files that still contain the aidlc managed marker. It leaves stories and unmarked files in place. A terminal init records the work-tracking and CI/CD choice in `.aidlc/aidlc.config.json`. Token values stay in the environment.
