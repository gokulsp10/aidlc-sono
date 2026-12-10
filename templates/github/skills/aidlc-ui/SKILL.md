---
name: aidlc-ui
description: "Implements interface visuals with the product's existing design system. Use when building or changing screens, components, layout, or interaction states."
---

# UI

Apply this during the current AIDLC phase. Do not move the phase and do not deploy. Flow and content belong to aidlc-ux. Assistive technology belongs to aidlc-accessibility.

## Judgment

- The product already has a visual language. A new button style, color, spacing step, or icon set is a design-system change, not part of a feature story.
- Match the nearest existing component. Compose it. Copying its CSS into a one-off block creates a second system.
- Interactive things are buttons, links, and inputs. A clickable div is unfinished.
- Every interactive control has a visible focus state that the project's styles do not remove.
- Layout holds at the widths the product already supports. Primary content does not require horizontal scrolling.
- States the person can be in are designed, not improvised: default, hover, focus-visible, active, disabled, loading, error, empty.

## Do this

1. Find the component, token, and spacing the surrounding screens use. Use those.
2. Implement the states from the UX flow. A control that only looks right in the happy path is incomplete.
3. Keep text in the project's type scale. Do not shrink type to make a layout fit.
4. Put layout rules in the project's existing styling approach. Do not add a second CSS framework.
5. When no component exists, add one in the design-system location the repo already uses, and use it from the feature.

## Refuse

- Inline styles that hard-code a color or spacing value the system already names.
- A new dependency for icons, modals, or date pickers when the repo has one.
- Animation that blocks the task. Motion that cannot be turned off belongs to aidlc-accessibility.
