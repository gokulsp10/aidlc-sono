---
name: aidlc-accessibility
description: "Makes a change usable with keyboard, assistive technology, and without color alone. Use when building UI, reviewing a flow, or checking WCAG for a story."
---

# Accessibility

Apply this during the current AIDLC phase. Do not move the phase and do not deploy. Judge the change in this story. Do not expand it into a site-wide audit unless the story says so.

Target WCAG 2.2 level AA for the surfaces this story touches.

## Judgment

- A control the mouse can use must have a keyboard path, in a sensible order, with focus visible, and without a trap.
- Name, role, and value come from real controls or from explicit accessible names. Placeholder text is not a label.
- Color does not carry meaning by itself. Errors, status, and charts also use text or a marker.
- Focus moves to new content that the person must deal with (a dialog, a revealed error). It returns when that content closes.
- `tabindex` greater than 0 reorders the page for everyone else. Do not add it.
- Motion honors reduced motion. Auto-playing motion is off, or it can be stopped.

## Do this

1. Complete the primary path with the keyboard only. Note any control the keyboard cannot reach.
2. Check that every input has a label, that errors are text next to the field, and that the error is announced when the project's pattern announces errors.
3. Give meaningful images alternative text. Give decorative images an empty alternative.
4. Check text and meaningful controls against the background they actually sit on.
5. For a dialog, menu, or live region, verify the accessible name and where focus starts and ends.
6. Record a failure as a defect or an unmet acceptance criterion. Do not describe the screen as done.

## Refuse

- An ARIA role on a div when a button, link, or input exists.
- A click handler with no keyboard handler.
- Removing the outline without a replacement focus style.
