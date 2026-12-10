---
name: aidlc-angular
description: "Implements Angular features in the style of the existing application. Use when changing Angular components, templates, routes, forms, services, or HttpClient calls."
---

# Angular

Apply this during development or defect fixing. Do not move the phase and do not deploy. If the repository is not an Angular application, stop and use the stack that is actually here.

Read `package.json` and one neighboring feature before writing. Match that version and that style. Do not upgrade Angular as part of a feature story.

## Judgment

- A standalone application stays standalone. Do not add an NgModule so a new component has somewhere to live.
- State follows the feature you are editing. If it uses signals, use signals. If it uses RxJS, use RxJS. Do not introduce a second state style in one feature.
- Change detection follows the component's neighbors. Do not call `detectChanges` to paper over a data-flow bug.
- Templates stay declarative. A method call in a template that allocates a new object or array will run every check. Compute the value in the class, a `computed`, or a pipe the project already uses.
- Routing follows existing feature routes. Lazy-load a new feature the same way its siblings are lazy-loaded. Guards and resolvers use the functional or class form already in the routes file.
- HTTP goes through `HttpClient` and the existing interceptors. A raw `fetch` beside `HttpClient` splits auth, errors, and tests.
- Forms are typed when the surrounding forms are typed. Do not drop a template-driven form into a reactive-forms feature.
- Subscriptions end. Prefer the `async` pipe, `takeUntilDestroyed`, or a signal. A naked `subscribe` needs the same teardown the file already uses.
- Dependency injection matches the file: `inject()` or the constructor, not a new pattern in one class.
- If the application is zoneless, do not reintroduce Zone.js assumptions. Update state in a way that notifies the current change-detection setup.

## Do this

1. Place the component, service, and route next to the feature they belong to.
2. Keep a container thin: it talks to services and passes inputs down. Presentational components do not call HTTP.
3. Type the HTTP response. Map server errors through the project's existing error path.
4. Use `@if`, `@for`, and `@switch` or the structural directives the current templates use. Do not mix both in one template.
5. Track repeated rows with a stable identity (`track` or `trackBy`), not the object index, when the row can be reordered or updated.
6. Add tests the way this repository tests Angular code. Test the behavior a person sees and the service rule. Do not assert private fields.
7. Put accessible names and keyboard behavior in the template. Follow aidlc-accessibility.

## Refuse

- A global mutable service for one screen.
- `any` on a response the schema can name.
- A new component library, state library, or CSS framework inside a feature story.
- Work in the constructor that can live in a field initializer or an injection context.
