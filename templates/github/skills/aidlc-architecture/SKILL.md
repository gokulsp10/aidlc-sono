---
name: aidlc-architecture
description: "Decides whether an ADR is required and writes the system decision a senior architect would sign. Use before implementing a large or risky story, or when choosing a boundary, datastore, or runtime."
---

# Architecture

The gate decides whether an ADR is required. This skill decides what that record must settle. Do not implement the product change here.

## Gate

1. Run `npx aidlc gate check --story <file> --phase architecture`.
2. When the result is waived, stop. Do not write an ADR.
3. When it fails because an ADR is missing, copy `.aidlc/templates/adr.md` to `docs/adr/<number>-<slug>.md`.
4. Fill the Context, Decision, and Consequences headings. Keep those heading lines.
5. Point the story at the file:

```
npx aidlc story set --story <file> --adr docs/adr/<number>-<slug>.md
```

6. Run the architecture gate again and stop when it passes.

## Judgment

- Extend the system that is already running. A new service, database, queue, or cloud product is a decision, and it belongs in the ADR. A new class next to its neighbors is not.
- Draw the boundary on a rate of change and a reason to fail independently. Two modules that always deploy together are one module.
- Name the owner of the data. Other parts may cache or display it. They do not become a second writer unless the ADR says so.
- Write the options you rejected and the cost of the one you kept: operability, rollback, and what the person sees when a dependency is down.
- A story that crosses a service, adds an API, adds a datastore, or is security sensitive does not skip the matching domain skill. SQL shape is aidlc-sql. Schema policy is aidlc-data. Cloud runtime is aidlc-azure or aidlc-aws, matching `cicd.system` and the stack already in the repo. Pipeline shape is aidlc-cicd.
- The ADR stays short enough that the implementer can follow it. A design essay that does not name the decision is not an ADR.

## Do this

1. Read the existing architecture notes and the last ADR before proposing a new shape.
2. State the constraint that forces a choice: consistency, latency, compliance, team ownership, or a hard dependency.
3. In Decision, name what is inside the change, what stays outside, and which existing component is reused.
4. In Consequences, name rollout, rollback, and the load or failure that would make this choice wrong.
5. Stop when the architecture gate passes or is waived.

## Refuse

- A new platform inside a feature story.
- An ADR that restates the ticket and never chooses.
- Diagrams that invent services the repository does not have, unless the decision is to add one.
