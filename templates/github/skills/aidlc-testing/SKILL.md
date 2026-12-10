---
name: aidlc-testing
description: "Chooses tests that fail when the promised behavior disappears. Use when adding unit, integration, contract, or end-to-end coverage for a story."
---

# Testing

Apply this during development or defect fixing. Do not move the phase and do not deploy. QA records the evidence and the gate. This skill decides which tests are worth writing.

## Judgment

- Test the risk. A pure mapping with no rule needs less than a permission check, a migration, or a retry.
- Follow the pyramid the repository already runs. Unit tests cover rules. Integration tests cover a real boundary the fakes would lie about: database, HTTP, or queue. End-to-end tests cover the story's primary path, not every validation message.
- Each acceptance criterion maps to a test or to a manual check the story names. A criterion with neither is not implemented.
- A test that still passes after the behavior is deleted is not a test. Assert the outcome the person or the caller observes.
- Wait on a condition the product already exposes. A fixed sleep makes the suite slow and still flaky.
- Fixtures contain the smallest row that exercises the rule. They are not a copy of production.
- A flaky test is a broken test. Fix the cause or remove the assertion. Do not wrap it in retries until it goes green.

## Do this

1. List the acceptance criteria and the one failure that would hurt. Map each to a test level.
2. Use the repository's test runner, fixtures, and fake services. Do not add a second test framework.
3. For a defect, add the regression that fails on the old code and passes on the fix.
4. Keep tests independent of order and of the clock, except where the test controls the clock.
5. Leave the command that runs the relevant tests in the development handoff. QA decides when tests are recorded as passed.

## Refuse

- Asserting private methods, log text, or CSS class names as the proof of a business rule.
- A snapshot of a whole page with no assertion a reviewer can read.
- Skipping a failing test to finish the story.
