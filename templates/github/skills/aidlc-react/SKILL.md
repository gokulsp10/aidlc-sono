---
name: aidlc-react
description: "Implements React features in the style of the existing application. Use when changing React components, hooks, routes, forms, or server-state calls."
---

# React

Apply this during development or defect fixing. Do not move the phase and do not deploy. If the repository is not a React application, stop and use the stack that is actually here.

Read one neighboring feature before writing. Match its components, data library, router, and test helper. Do not upgrade React or add a state library as part of a feature story.

## Judgment

- Components are functions, as the surrounding code is. Do not add a class component.
- Derived values are computed during render. `useEffect` synchronizes with something outside React. It is not a place to copy props into state.
- Server state stays in the client the project already uses. A new `useEffect` plus `useState` fetch, beside React Query, SWR, or a router loader, is a second cache.
- Lists use a stable key from the data. The array index is a key only when the list is static.
- Memoization is a response to a measured render cost. Wrapping every component in `memo` and every value in `useMemo` hides the expensive child.
- Effects have a complete dependency list. Silencing the lint rule keeps a stale bug.
- A server component and a client component stay on the sides the project already drew. Do not import server-only code into a client module.
- Forms use the form approach already in the feature.

## Do this

1. Put the component next to the feature it belongs to. Lift state only to the nearest owner that reads or writes it.
2. Handle loading, error, and empty in the same component pattern the page already uses.
3. Keep event handlers talking to the project's data API. Invalidate or update the cache the way neighboring mutations do.
4. Route with the existing router. A view a person would refresh or share has a URL.
5. Test behavior with the repository's testing library: what the person sees and what they can do. Do not assert hook internals.
6. Follow aidlc-accessibility for names, keyboard, and focus.

## Refuse

- Fetching during render.
- A new global store for one screen.
- Suppressing a dependency-array warning without a comment that names the external subscription.
- Copying a server payload into five pieces of state when the component can read the payload.
