---
name: AIDLC
description: "Lifecycle guardrails for requirements, stories, architecture, implementation, QA, defects, Jira, and release."
applyTo: "**"
---

This project uses AIDLC. Choose the AIDLC agent for lifecycle work. Phase agents live in `.github/agents`. Domain skills live in `.github/skills` next to the phase skills. Use the domain skill whose description matches the change. The phase skill still owns the gate.

- Record story state with the `aidlc story` commands. Story files live in `.aidlc/stories/`.
- Treat `npx aidlc gate check` as the pass or fail decision. A chat summary is not a passed gate.
- Move a story forward with `npx aidlc story set --phase`. The command refuses the move when the destination gate fails.
- Change application code only while the story is in development or defects.
- Record QA on the story. File a failed check with `npx aidlc story defect` instead of quietly patching during QA.
- Do not invent a Jira key. Push a draft story and use the key Jira returns.
- Deploy only with `npx aidlc deploy run` after the release gate passes.
- Do not put tokens, passwords, or connection strings in stories, ADRs, source, `.aidlc/aidlc.config.json`, `.aidlc/enterprise.json`, or `.aidlc/audit.jsonl`.
- Engagement floors in `.aidlc/enterprise.json` win over a weaker project threshold. A named client requires `npx aidlc evidence` before release.

Lengths, sizes that require an ADR, and blocking severities are set in `.aidlc/aidlc.config.json`. The gate reads that file. Work tracking and CI/CD choices in that file name the environment variables. Do not copy token values into the repository.
