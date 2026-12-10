---
name: aidlc-ux
description: "Designs the user flow, information, and states for a change. Use when shaping screens, steps, empty and error behavior, or the words a person sees."
---

# UX

Apply this during the current AIDLC phase. Do not move the phase and do not deploy. Visual styling belongs to aidlc-ui. Keyboard, names, and contrast belong to aidlc-accessibility.

## Judgment

- Design the job, then the screens. A step that exists only to explain the previous step should be deleted.
- One view has one primary action. Secondary actions stay available and visually quieter.
- Every flow states empty, loading, success, error, and no-permission. A missing state becomes a blank screen in production.
- Use words the person already uses. Internal table names, exception text, and team jargon do not appear in the interface.
- The URL or return point is part of the flow when the person would bookmark, refresh, or share it.
- Count the decisions on the primary path. Each decision needs a reason a new user can answer.

## Do this

1. Write the primary path as a short sequence of what the person does and what they see next.
2. For each step, name the one primary action and the recovery when it fails.
3. Turn each observable outcome into an acceptance criterion. A criterion that names a widget but not a result is incomplete.
4. Reuse an existing flow in the product before adding a new one. Call out the flow you copied.
5. Hand structural accessibility decisions to aidlc-accessibility before development starts.

## Refuse

- A wizard whose steps do not change the outcome.
- Error text that tells the person to "contact support" when the correction is known.
- A confirmation dialog for a reversible action.
