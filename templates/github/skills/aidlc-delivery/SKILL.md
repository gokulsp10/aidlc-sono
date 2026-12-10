---
name: aidlc-delivery
description: "Prepares build, environment, migration, and rollback so a release is repeatable. Use when changing pipelines, environments, or the path to production. The release gate stays with aidlc-github-release."
---

# Delivery

Apply this while preparing a release. Do not dispatch a deploy yourself. `npx aidlc deploy run` remains the command that dispatches the configured GitHub Actions workflow, and only after the release gate passes.

Azure DevOps and AWS values in the developer environment are the team's setup. Do not report a deploy to those systems as done unless a pipeline run shows it.

## Judgment

- The pipeline builds, tests, and then deploys. Pipeline structure belongs to aidlc-cicd. A required check that is red stops the release. An empty required-check list means every recorded check must pass.
- Promote the same artifact across environments. Rebuilding production from a different commit is a different release.
- Code is the same in every environment. Configuration and secrets change. Secret values live in the CI secret store. The repository holds names only.
- Migrations run in the order the project already uses, and they stay compatible with the previous application version for the length of the rollout. Follow aidlc-data and aidlc-reliability.
- A release has a rollback that a person who did not write the change can run. If rollback is "restore the database from backup," say how long that takes and who approves it.
- Manual production steps are written in the place operators already look, or they are removed. A step that lives only in the author's memory is not a step.

## Do this

1. Read `github.deployWorkflow` and `github.requiredChecks` in `.aidlc/aidlc.config.json` before talking about deploy.
2. Confirm the story's checks are among the required checks, or that the pipeline runs them on the release branch.
3. Confirm environment-specific values are not hard-coded in source.
4. Name the artifact, the environment order, the migration, and the rollback in the release notes or the story verification.
5. Hand the actual dispatch to the release skill.

## Refuse

- A production deploy from a laptop.
- A pipeline change that disables tests to make a release green.
- Editing a secret into a workflow file, a story, or a chat summary.
