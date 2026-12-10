---
name: aidlc-reliability
description: "Designs the change so a dependency failure, a duplicate delivery, or a bad release has a defined outcome. Use for timeouts, retries, rollout, rollback, and degradation."
---

# Reliability

Apply this during architecture or development. Do not move the phase and do not deploy.

## Judgment

- Name what fails: the dependency is down, the call times out, the write is partial, the message arrives twice, or the new version is bad.
- Timeouts are finite. Retries use a limit and backoff, and only on operations that are safe to repeat. Follow aidlc-backend for the transaction around that work.
- The previous version of the application must keep running during a rolling deploy. A migration that only the new code understands will break the instances that have not restarted. Follow aidlc-data.
- Rollback is a revert of the release, or the story includes the data repair. A change that cannot be reverted needs that fact in the ADR before development.
- Degradation is a product decision: what the person sees when the dependency fails. Silence and a spinner are not a decision.
- A feature flag is appropriate when the project already has flags and the blast radius is large. Do not introduce a flag system inside one story.
- New work has a bound: page size, queue batch, or in-flight calls. Unbounded fan-out becomes an incident.

## Do this

1. Write the failure behavior next to the integration: timeout, retry policy, and what the caller returns.
2. Confirm a duplicate delivery does not create a second charge, a second record, or a second message to the user.
3. Confirm the rollout order: migration, then application, or the compatible pair the project already ships.
4. Name the rollback step in the story verification when the change touches persisted data or a public contract.
5. Add the signal from aidlc-observability that tells you the fallback is in use.

## Refuse

- A retry loop with no limit.
- A queue, cache, or circuit breaker added without the story or the ADR.
- Catching an error and proceeding as if the write succeeded.
