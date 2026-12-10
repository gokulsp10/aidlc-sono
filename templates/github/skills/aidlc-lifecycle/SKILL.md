---
name: aidlc-lifecycle
description: "Moves one story through intake, readiness, architecture, development, QA, defects, and release. Use when coordinating AIDLC work or choosing the next phase."
---

# AIDLC lifecycle

Run one story through one phase at a time. Delegate the phase to its agent.

1. Locate the story in `.aidlc/stories/`. If none exists, start at intake.
2. Read the story's `phase`.
3. Run `npx aidlc gate check --story <file>` for that phase.
4. Do the phase work with the matching skill: aidlc-requirements, aidlc-story-readiness, aidlc-architecture, aidlc-development, aidlc-qa, aidlc-defects, aidlc-jira, or aidlc-github-release.
5. Inside that phase, also follow the domain skill whose description matches the change: aidlc-product, aidlc-ux, aidlc-ui, aidlc-accessibility, aidlc-angular, aidlc-react, aidlc-frontend, aidlc-api, aidlc-backend, aidlc-data, aidlc-sql, aidlc-security, aidlc-testing, aidlc-performance, aidlc-observability, aidlc-reliability, aidlc-delivery, aidlc-cicd, aidlc-azure, aidlc-aws, aidlc-code-review, aidlc-technical-writing, or aidlc-enterprise. Also follow aidlc-chat when the user asks for a command, a sprint, or status. A domain skill does not move the phase and does not deploy.
6. Move forward only with `npx aidlc story set --story <file> --phase <phase>`. A failed gate means you stay put and report the blockers.

Phase order is intake, readiness, architecture, development, QA, then release. Architecture can be waived by the gate. Defects sit between QA and development: file them from QA, fix them, then return to QA.

Jira sync can happen from intake onward. Deployment happens only in release.

End every turn with the story key, the phase, the gate result, and one next action.
