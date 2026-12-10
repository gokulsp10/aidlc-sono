---
name: aidlc-enterprise
description: "Applies the engagement policy: gate floors, the audit log, and the release evidence pack. Use before release and when a gate threshold is in question."
---

# Enterprise

Apply this during the current phase. Do not deploy from this skill.

`.aidlc/enterprise.json` is the engagement contract. It names the client, the program, and the owner, and it sets the floors under which a project cannot weaken a gate.

## Judgment

- The gate uses the stricter value of the project config and the floors. A story does not pass because someone lowered `.aidlc/aidlc.config.json` below the floor.
- Do not edit the floors down to clear a blocker. Change the story, or ask the engagement owner to change the policy in the open.
- A named client means release writes an evidence pack first. `npx aidlc evidence --story <file>` records the story, the acceptance evidence, the defects, and the gate result for each phase. Run it again when the story changes. The command replaces the previous pack.
- `.aidlc/audit.jsonl` records gate checks, phase moves, evidence packs, and deploy attempts. Leave it in the repository. Deleting a failed gate from the log is a defect in the engagement.
- The pack and the log contain story text. They do not contain tokens, passwords, or connection strings.

## Do this

1. Read the engagement client. When it is empty, set it once:

```
npx aidlc enterprise set --client "<client>" --program "<program>" --owner "<owner>"
```

2. Before `npx aidlc deploy run`, run `npx aidlc evidence --story <file>` when a client is named.
3. If a gate fails, report the blocker from `npx aidlc gate check`. Do not describe the pack as a passed gate.

## Refuse

- A release for a named client with no evidence pack.
- A local config change whose only purpose is to slip under a floor.
- Copying a secret into the policy, the pack, or the audit log.
