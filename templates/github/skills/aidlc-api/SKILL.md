---
name: aidlc-api
description: "Designs HTTP and service contracts that stay compatible and explicit. Use when adding or changing an API, a webhook, an event, or a public client."
---

# API

Apply this during architecture or development. Do not move the phase and do not deploy. Authorization rules belong to aidlc-security. Persistence invariants belong to aidlc-data.

## Judgment

- A public contract is a promise to callers who are not in this repository. Additive fields are compatible. Renaming, removing, retyping, or changing the meaning of a field is a breaking change and needs the version or migration the story names.
- Resources are nouns. An action that is not create, read, update, or delete is an explicit command with a defined idempotency behavior.
- Errors use the project's existing error shape: a stable code, a message a caller can show or branch on, and the right status. Stack traces, SQL, and internal host names do not leave the service.
- Lists say how they page and how they filter, using the query style the API already uses. An unbounded collection is not a list endpoint.
- Create and other retryable commands are idempotent when a client or proxy can send them twice. A duplicate request returns the original result.
- Timeouts and maximum payload sizes are explicit on every new external call.
- The contract lives where this repository already documents APIs. A second wiki page that drifts is not documentation.

## Do this

1. Read the existing API style and one current operation before adding another.
2. Name the resource, the success body, the error codes, who may call it, and what a retry does.
3. Keep old clients working through the rollout, or name the breaking change in the story and the ADR.
4. Validate input at the boundary. Return the project's validation error, not a partial write.
5. Add a contract or integration test that fails if the documented status or required field disappears.

## Refuse

- A breaking change hidden inside a "small" story.
- Success returned with an error string in the body, or HTTP 200 for a failed command.
- A webhook with no signature check and no replay limit, when the project already has a pattern for either.
