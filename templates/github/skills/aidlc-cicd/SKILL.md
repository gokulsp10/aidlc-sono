---
name: aidlc-cicd
description: "Designs the pipeline for the CI/CD system this project already uses: GitHub Actions, Azure DevOps, or AWS. Use when changing build, test, or deploy stages. Dispatch stays with aidlc-github-release."
---

# CI/CD

Apply this when the story changes how software is built, tested, or promoted. Do not move the phase. Do not dispatch a production deploy yourself.

`npx aidlc deploy run` dispatches only the GitHub Actions workflow named in `github.deployWorkflow`. When `cicd.system` is `azure-devops` or `aws`, those credentials are the team's setup. A deploy to that system is done only when that system's pipeline run shows it. Release checklist and rollback ownership stay with aidlc-delivery.

## Judgment

- Read `cicd.system` in `.aidlc/aidlc.config.json` and edit the pipeline the repository already has for that system. Do not add a second CI system in the same story.
- The pipeline has a build, the tests that can fail the story, and then a deploy. A required check that is red stops promotion. Commenting out a test step is not a fix.
- Build once. Promote that artifact. A production stage that compiles again from a different commit is a different release.
- Secrets come from the CI secret store, Key Vault, or the AWS secret store. The YAML or pipeline definition contains names. It does not contain token values.
- Environments are ordered the way this project already orders them. A production stage requires the approval or environment protection the project already uses. Do not remove that protection to finish a story.
- Pull-request pipelines do not deploy to production and do not hold production credentials.
- Database migration steps follow aidlc-data: compatible with the previous app version, bounded, and in the project's existing migration step.
- The main branch is deployable. A pipeline that is green while the artifact cannot start is not green.
- Cache dependencies. Do not cache the test result. A cache hit is not a test pass.

## Do this

1. Open the existing workflow, `azure-pipelines` definition, or AWS pipeline template. Match its stages, naming, and runner or agent pool.
2. Add the new check so a failure is visible and blocks promotion. Wire the name into `github.requiredChecks` only when this project uses GitHub checks as the gate and the story asks for that check to be required.
3. Keep pull-request scope to build and test. Put deploy on the branch or environment the project already trusts.
4. Use the environment names already in the pipeline for URLs, regions, and accounts. Do not hard-code a production id that belongs in a secret or a variable group.
5. Show the rollback stage or the documented re-run of the previous artifact. aidlc-delivery records who runs it.
6. Leave the dispatch of the GitHub workflow to `npx aidlc deploy run` when GitHub Actions is the deploy path.

## Refuse

- A secret value written into a workflow, variable template, story, or log.
- `continue-on-error` or the host's equivalent on the test or deploy step.
- A self-hosted runner change that exposes production credentials to forks or pull requests from outside the trusted set.
- A manual production deploy from a laptop as the designed path.
