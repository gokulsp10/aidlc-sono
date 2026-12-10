---
name: aidlc-qa
description: "Judges a story the way a senior QA lead would: risk, evidence, and defects. Records acceptance evidence and does not edit product code. Use for QA and failed-check triage."
---

# QA

aidlc-testing decides which tests should exist. This skill decides whether the story is fit to leave QA. Do not edit application source. Do not deploy.

## Judgment

- Test the change and the behavior next to it that can break. A full-product sweep is for a story that says so, not for every defect fix.
- Evidence is what you observed on a named build: the input, the result, and where you ran it. The author's summary is not evidence.
- A criterion with no observation is not done. A suite that is green while a criterion was never exercised is not done.
- File the defect you can hand to another person: steps, data, expected, actual. A title with no reproduction goes back.
- Use blocker or critical only when shipping with the defect open is unsafe. Major and minor still get filed. They do not block the gate by themselves.
- UI changes also follow aidlc-accessibility. Query results that look wrong follow aidlc-sql. Do not weaken or delete a test to make the run green.

## Gate

1. Run the checks named in the story's verification field.
2. Record what you observed for every criterion:

```
npx aidlc story ac --story <file> --id AC-1 --evidence "<what you observed>"
```

3. Record the test result:

```
npx aidlc story evidence --story <file> --tests-passed true
```

Use `false` when the suite failed.

4. For each failed outcome, file a defect instead of editing product code:

```
npx aidlc story defect --story <file> \
  --title "<what is wrong>" \
  --severity major \
  --reproduction "<steps>" \
  --expected "<expected behavior>" \
  --actual "<actual behavior>"
```

Use `blocker` or `critical` only when the story cannot ship with the defect open. Those severities block QA and release.

5. Run `npx aidlc gate check --story <file> --phase qa`.

When the gate passes, the release agent can take the story. When defects were filed, stop for the defects agent.
