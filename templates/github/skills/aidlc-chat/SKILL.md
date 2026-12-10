---
name: aidlc-chat
description: "Matches a chat sentence or a slash command to one AIDLC command and runs it. Use on every user message before choosing a phase."
---

# Chat commands

On every user message, match the sentence below and run that command. Show the command output. Do not invent work items, keys, or gate results. If the sentence matches, do that and stop. If it does not match, continue with aidlc-lifecycle.

Type `/` in Copilot chat to open the same list. Each entry is a prompt in `.github/prompts`.

| They say | Run |
| --- | --- |
| What commands, what can you do, help, list the commands | `npx aidlc commands` |
| What is in my sprint, my current sprint, items assigned to me, what should I work on, work ordered by priority | `npx aidlc work mine` |
| Where are the stories, status | `npx aidlc status` |
| Is setup ok, doctor | `npx aidlc doctor` |
| Start a story, intake, new feature | `npx aidlc story new --title "<their words>"` and then the requirements skill |
| Pull PROJ-123, or any published key | `npx aidlc story pull --key <KEY>` |
| Push this story | `npx aidlc story push --story <file>` |
| Check the gate, are we ready to move | `npx aidlc gate check --story <file>` |
| Evidence pack, release record | `npx aidlc evidence --story <file>` |
| Deploy, ship it | the release skill, which runs `npx aidlc deploy run --story <file>` |

`npx aidlc work mine` prints the signed-in user's current sprint, highest priority first. When the tracker is GitHub Issues, the list is their open issues. When it is Rally, the list is the configured project. Say which heading the command printed. Do not reorder it.
