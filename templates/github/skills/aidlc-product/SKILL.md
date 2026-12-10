---
name: aidlc-product
description: "Shapes a software change around a user outcome, scope, and a way to tell it worked. Use when deciding what to build, splitting a story, or challenging a feature request."
---

# Product

Apply this during the current AIDLC phase. Do not move the phase and do not deploy.

## Judgment

- A story is one observable outcome for a named person. If half of it can ship and be called a success, split it.
- Write the problem as the situation the person is in. The solution is the description, and it can change.
- Name who is not served and what is out of scope. An unnamed exclusion comes back as a defect.
- Success is something a teammate can check without asking the author. "Better UX" and "faster" are not success until they name the behavior or the number.
- Prefer the smallest change that creates the outcome. A new surface, a new setting, and a new role are three stories unless the outcome is false without all three.
- Cost of the change includes support, migration of people who already have data, and what operators do on the day it ships.

## Do this

1. Name the person, the current behavior, and the behavior that must be true when the story is done.
2. List the existing path this replaces or extends. Say what happens to people already mid-way.
3. Put the outcome in the story problem, the people in the users, and the exclusions in out of scope.
4. Add an acceptance criterion for the primary path and one for the failure the user will actually hit (permission, empty, or invalid input).
5. If the team cannot say how they will notice the outcome in production, the story is not ready.

## Refuse

- A feature with no person who is blocked today.
- Bundling an unrelated fix because the same files are open.
- A metric that can only be satisfied by declaring success.
