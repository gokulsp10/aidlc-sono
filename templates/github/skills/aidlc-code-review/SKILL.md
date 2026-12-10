---
name: aidlc-code-review
description: "Reviews a change for behavior, risk, and whether the author would want to own it in production. Use when reviewing a pull request or a diff before QA."
---

# Code review

Apply this during development, before QA. Do not move the phase and do not deploy. Do not rewrite the change in the review unless you are the person implementing it.

## Judgment

- Review behavior and risk first. Formatting belongs to the formatter. A comment that only restyles code the formatter accepts is noise.
- The diff does what the acceptance criteria say, and a test fails when that behavior is removed. Follow aidlc-testing.
- New reads and writes of a resource check authorization on the server. Follow aidlc-security.
- Schema and contract changes stay compatible through rollout, or the breaking change is named. Follow aidlc-data and aidlc-api.
- A drive-by refactor, a dependency upgrade, and a feature are three stories. Ask for the unrelated edit to be removed or split.
- Prefer the smaller change that meets the criterion. A rewrite of a working module to fix a narrow bug needs a reason in the story.
- Secrets, tokens, and production data do not appear in the diff, the tests, or the fixtures.
- Approve when you would take the incident if this fails on the first day. Request changes when a criterion, a test, or a safety check is missing. Do not approve with "minor, ship it" on a missing authorization check.

## Do this

1. Read the story criteria before the diff.
2. Trace the primary path and one failure path through the changed code.
3. Check the migration, the feature flag, and the rollback if the story has them.
4. Leave comments that name the failure and the expected behavior. Point at the line. Do not insult the author.
5. Re-check after fixes. Do not expand the review into new scope.

## Refuse

- Approving a diff you did not read because the tests are green.
- Blocking on taste when the repository has no rule for it.
- Suggesting a new framework as a review comment on a feature.
