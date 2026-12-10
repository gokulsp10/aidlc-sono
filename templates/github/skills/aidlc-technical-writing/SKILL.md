---
name: aidlc-technical-writing
description: "Writes the operator, API, or user documentation the change requires, in the place the repository already keeps that fact. Use when a story changes setup, a command, a contract, or a runbook."
---

# Technical writing

Apply this during the current AIDLC phase. Do not move the phase and do not deploy. Architecture decisions stay in the ADR the architect skill creates. Do not open a second decision log.

## Judgment

- Document the task the reader is trying to finish, then the steps. A document that explains the author's design and never says what to do will not be used at 2am.
- Put the fact in the file that already owns it: the README for setup, `docs/` for operator guides, the API description for contracts, the ADR for decisions. A new file needs a reader who does not already have a home for that fact.
- The change and the doc ship in the same story when an operator, a caller, or a teammate must act differently. A follow-up documentation story is how the doc never lands.
- Commands are the commands the repository actually runs. Copy them from the script or the help text. Do not invent flags.
- Keep secrets out of examples. Use placeholders that look like placeholders.
- Delete or update the sentence the change made false. Stale setup steps cause the next incident.

## Do this

1. Name the reader: a new developer, an operator, or an API caller.
2. Update the existing page that reader would open. Link it from the story verification when the doc is the evidence.
3. Include the failure they are likely to hit and the correction, when you know it.
4. Prefer a short sequence of commands over a paragraph about the architecture.
5. Read the page once as that reader, without the author's context, and fill the step you had to remember.

## Refuse

- Marketing language in a runbook.
- A screenshot as the only copy of a command.
- Pasting tokens, tenant ids that are secret, or production connection strings into an example.
