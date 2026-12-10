---
name: aidlc-backend
description: "Implements server behavior with clear transactions, timeouts, and failure behavior. Use when changing services, handlers, jobs, or domain logic."
---

# Backend

Apply this during development or defect fixing. Do not move the phase and do not deploy.

## Judgment

- One transaction protects one business invariant. Do not hold a database transaction open across a remote call.
- Anything a client, worker, or webhook can deliver twice must be safe to run twice, or the duplicate must be rejected with the project's idempotency key.
- Validate at the trust boundary. After that, internal code can rely on the types it was given.
- Put business rules where this codebase already puts them. Do not grow a controller or a handler into the only place a rule exists if neighbors use a service or domain module.
- Every outbound call has a timeout. Retry only operations that are idempotent, with a limit and backoff the project already uses.
- Two writers on the same record need the project's existing version column, lock, or constraint. A read-then-write with nothing between them will lose an update.
- Configuration comes from the environment names the project already uses. A new secret is an environment variable, never a literal.
- The new code still behaves when yesterday's data is in the database. Follow aidlc-data for the migration.

## Do this

1. Name the invariant the change protects, and the test that fails when it breaks.
2. Map external failures to the project's error type. Include a correlation id the logs already understand.
3. Bound the work: page size, batch size, or maximum items per request.
4. Keep the layering you found. A repository does not send email. A controller does not assemble SQL if the project has a data layer.
5. Follow aidlc-api for the contract and aidlc-observability for how production will see a failure.

## Refuse

- A catch that logs and returns success.
- A retry of a non-idempotent operation.
- A background job with no bound and no visible failure.
- Shared mutable state in a process-wide singleton when the project is running more than one instance.
