---
name: aidlc-security
description: "Builds the change so it fails closed on identity, authorization, input, and secrets. Use when the story touches auth, data access, uploads, redirects, or untrusted input."
---

# Security

Apply this during architecture, development, or review. Do not move the phase and do not deploy. This skill hardens the change. It does not explain how to break a system.

## Judgment

- Authentication uses the mechanism the application already has. A second login, a second token format, or a custom crypto implementation is a new product and needs an ADR.
- Authorization is checked on the server against the specific resource. A hidden button is not authorization. A role check that ignores which record is being read will leak the neighbors' data.
- Untrusted input is parsed into a typed value at the boundary. Queries are parameterized. Output is encoded for the context it lands in. Redirect targets are an allowlist.
- Secrets, tokens, connection strings, and session identifiers stay in the environment or the project's secret store. The diff is part of the review: search it for keys before finishing.
- Cookies that carry a session follow the flags the application already sets: Secure, HttpOnly, and SameSite.
- Logs may contain an identifier a support person can search. They do not contain passwords, authorization headers, session tokens, or full payment data.
- A new dependency is a supply-chain decision. Prefer code the repository can already express. When a package is justified, choose one the project already uses or a maintained library, and pin it the way the repo pins dependencies.
- Failures deny the action. A missing permission check defaults to no.

## Do this

1. Name the actor, the resource, and the operation. Confirm the server checks all three.
2. For a story marked security sensitive, record the threats that apply (spoofing, tampering, disclosure, repudiation, denial of service, elevation) in the ADR or the story verification.
3. Add a test where a caller who does not own the resource is rejected.
4. Confirm errors do not include stack traces, SQL, or filesystem paths.
5. Confirm the change does not write a secret into source, stories, fixtures, or `.aidlc/`.

## Refuse

- Security through obscurity as the only control.
- Disabling certificate checks, CSRF protection, or authorization "until the demo."
- Rolling your own password storage, token signature, or encryption when the platform provides one.
- A file upload that trusts the client-supplied name, type, or path.
