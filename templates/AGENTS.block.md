## AIDLC

This project uses the AIDLC lifecycle. Prefer the AIDLC agent and the phase agents in `.github/agents`.

Story state lives in `.aidlc/stories/`. Pass and fail decisions come from `npx aidlc gate check`. Move forward with `npx aidlc story set --phase`. Change application code only in development or defects. Deploy only with `npx aidlc deploy run` after the release gate passes. Do not invent a Jira key or store tokens in the repository.

Procedures for each phase, and the domain skills for product, UX, UI, accessibility, Angular, React, frontend, API, backend, data, SQL, security, testing, performance, observability, reliability, delivery, CI/CD, Azure, AWS, review, documentation, and the engagement policy, are in `.github/skills`. A domain skill does not move the phase. Thresholds are in `.aidlc/aidlc.config.json`.
