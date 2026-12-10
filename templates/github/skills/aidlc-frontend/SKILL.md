---
name: aidlc-frontend
description: "Applies shared frontend judgment across UI stacks. Use when changing client code and the Angular or React skill does not already cover that stack."
---

# Frontend

Apply this during development or defect fixing. Do not move the phase and do not deploy.

If the application is Angular, follow aidlc-angular for component and framework code. If it is React, follow aidlc-react. Use this skill for the decisions those skills share, and for any other UI stack.

## Judgment

- Detect the framework, bundler, and styling from the repository. Write the idioms already in the feature. A story does not introduce a second framework.
- Separate server state from UI state. The server state has one cache. UI state is the open panel, the unsaved field, and the selection.
- A component has one reason to change. When a file fetches, formats, and lays out a page, split it along the line the neighboring feature uses.
- URLs are part of the interface. A view the person would bookmark has a route.
- Errors appear in the interface with a next step. A console message is not error handling.
- Unbounded lists are paged or virtualized the way the product already pages.
- Ship only the code the feature needs. Do not import a large library for one helper the repo can already express.

## Do this

1. Read the closest existing screen and follow its data flow, file layout, and styling entry point.
2. Keep the primary path working with the keyboard and with the project's loading and error components.
3. Add the client test type this repository already runs for UI.
4. Follow aidlc-ui for visuals and aidlc-accessibility for assistive behavior.
5. When the change adds a network call, type the response and use the existing client wrapper.

## Refuse

- A new UI toolkit, CSS framework, or fetch wrapper inside a feature story.
- Business rules that exist only in the client when the server must enforce them. Follow aidlc-security for that check.
- Silent failure that leaves the previous screen looking successful.
