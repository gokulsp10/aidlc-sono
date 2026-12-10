---
name: aidlc-observability
description: "Makes production failures visible with the logs, metrics, and traces the project already uses. Use when a change can fail after release or adds an operation operators must see."
---

# Observability

Apply this during development or defect fixing. Do not move the phase and do not deploy. Do not add a second telemetry vendor.

## Judgment

- If the new path can fail in production, an operator needs a way to see that failure without reproducing it.
- Use the logger, metrics, and tracer already in the process. A new SDK for one feature splits the incident response.
- A log event has a stable name, the outcome, and the correlation id the project already propagates. It does not have secrets, tokens, or full personal payloads.
- A new externally visible operation gets a count, an error count, and a latency, named the way neighboring operations are named.
- An alert is a page someone can act on. A dashboard panel is for a question. Do not add an alert that fires on a condition with no response.
- User-visible failures include an identifier support can search. "Something went wrong" with no id cannot be diagnosed.
- Health checks prove the process can serve. They do not depend on an optional downstream call unless the product is unusable without it.

## Do this

1. Name the failure you expect in production and the signal that will show it.
2. Emit that signal through the existing helper, at the boundary where success or failure is known.
3. Include the story's operation name and the correlation id. Omit request bodies and credentials.
4. Add a trace span only where the project already traces that kind of call.
5. When the story asks for an alert, write the condition, the threshold, and the first action the on-call person takes.

## Refuse

- `console.log` or `print` left in as the production diagnostic.
- Logging every successful call at error level.
- A metric with a high-cardinality label such as a raw user id or a full URL.
