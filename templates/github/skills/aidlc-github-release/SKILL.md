---
name: aidlc-github-release
description: "Checks GitHub checks and dispatches the configured deploy workflow after the release gate passes. Use for pull requests and deployment."
---

# GitHub release

1. Record the pull request:

```
npx aidlc story evidence --story <file> --pr-url "https://github.com/org/repo/pull/123"
```

2. Read live checks and store the result:

```
npx aidlc deploy check --story <file> --record
```

3. Run `npx aidlc gate check --story <file> --phase release`.
4. When it passes, and the user asked to deploy, dispatch the workflow named in `github.deployWorkflow`:

```
npx aidlc deploy run --story <file>
```

`deploy run` checks GitHub again and refuses to dispatch when the release gate fails. Do not call `gh workflow run` yourself. Do not force-push. Do not edit product code in this skill.

An empty `github.deployWorkflow` is a stop. Ask the project owner to set it. Do not guess a workflow name.
