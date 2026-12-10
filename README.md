# AIDLC

AIDLC installs an agentic software lifecycle into a project. After installation, Visual Studio Code lists **AIDLC** in the Copilot agent dropdown. Specialist agents cover requirements, story readiness, architecture, development, QA, defects, Jira, and GitHub deployment. A local gate command is the pass or fail decision those agents and CI both use.

```
intake → readiness → architecture → development → QA → release
                          │                         │
                          └── waived when the       └── defects return here
                              story is small            after a failed check
                              and low risk
```

## Install

From a project:

```bash
npm install aidlc-sono --save-dev
```

The npm package name is `aidlc-sono` for Sonata Software. The command stays `aidlc`.

Install copies the agents, skills, prompts, instructions, and the default config into the project. It does not ask questions. The same copy runs on `npm install` unless `AIDLC_SKIP_INIT=1` is set, npm is configured to ignore scripts, or the command runs in CI. CI should use the files you committed and run the gate explicitly.

Until this package is published, install it from a local checkout: `npm install --save-dev ../AIDLC`.

## First init

Run this once in the project terminal:

```bash
npx aidlc init
```

Init looks at the project folder.

- An existing project (source files, a manifest such as `go.mod` or `pom.xml`, or package dependencies) gets `docs/architecture.md`, `docs/project-context.md`, and `docs/adr/README.md` when those files are missing. The architecture note is a Mermaid diagram of the top-level folders plus an inventory. Later inits leave those files in place.
- A new project gets no architecture notes. Start with `/AIDLC intake`.
- `.aidlc/project.json` records the scan. It has no secrets.
- `.vscode/settings.json` selects **AIDLC** for new Copilot chats when that file is plain JSON and the keys are not already set. Restart VS Code if a chat is already open. The agent stays in the dropdown either way.

Init then asks how work items are tracked (Jira, GitHub Issues, or Rally) and where CI/CD runs (GitHub Actions, Azure DevOps, or AWS). It prints one PowerShell command per value:

```powershell
[System.Environment]::SetEnvironmentVariable('JIRA_API_TOKEN', 'the-token-you-typed', 'User')
```

Accept the prompt and init runs those commands for the current Windows user. You can also copy them and run them yourself. Open a new terminal, then restart VS Code, so the new values are visible. The same commands cover the GitHub token, the Rally API key, the Azure DevOps token, and the AWS keys or profile.

Token values are not written to `.aidlc/aidlc.config.json` or any other project file. The config stores the variable names, the Jira project key, the Rally workspace and project names, the GitHub workflow file, the Azure DevOps organization URL, and the AWS region and profile.

Scripted setup uses the same flags and skips the prompts. `--apply-env true` is the only switch that writes the user environment from a script. Leave it off to print the commands.

```bash
npx aidlc init --non-interactive --work-system jira --jira-url https://yourcompany.atlassian.net --jira-email you@yourcompany.com --jira-token "$JIRA_API_TOKEN" --jira-project PROJ --cicd github --github-repo org/repo --github-token "$GITHUB_TOKEN" --deploy-workflow deploy.yml --required-checks build,test
```

`npm install` passes `--auto` and stops after the file copy. `--dry-run` does the same.

Commit `.github/`, `.aidlc/`, `docs/`, and `AGENTS.md`. Teammates then get the same agents from the repository. Each developer still runs `aidlc init` once on their machine so the tokens stay in their user environment.

## Select the agent

Init writes these settings when they are missing:

- `chat.newSession.defaultMode` = `AIDLC`
- `github.copilot.chat.cli.customAgents.enabled` = `true`
- `chat.agent.enabled` and `chat.useAgentsMdFile` = `true`

1. Open the project folder in Visual Studio Code.
2. Restart VS Code after the first init.
3. Open a new Copilot chat. The mode for that chat is AIDLC when this VS Code build honors `chat.newSession.defaultMode`.
4. If the chat opens on another mode, choose **AIDLC** in the agent dropdown.

Phase agents are in the same dropdown: **AIDLC Requirements**, **AIDLC Readiness**, **AIDLC Architect**, **AIDLC Developer**, **AIDLC QA**, **AIDLC Defects**, **AIDLC Jira**, and **AIDLC Release**.

Type `/` in Copilot chat to open the command list: **AIDLC commands**, **My sprint**, **AIDLC status**, **AIDLC doctor**, intake, ready, architect, implement, QA, fix, Jira pull, Jira push, and deploy. A sentence works too. "What are the items in the current sprint for me?" runs `npx aidlc work mine` and lists the signed-in user's sprint, highest priority first. GitHub Issues returns the open issues assigned to them. Rally returns the configured project. The tracker comes from `aidlc init`.

In the Local harness, the orchestrator offers handoff buttons between phases. In Copilot, ask AIDLC to delegate to the phase agent, or select that agent yourself.

## What the agents enforce

| Phase | Agent | What has to be true before leaving |
| --- | --- | --- |
| Intake | AIDLC Requirements | Problem and at least one user |
| Readiness | AIDLC Readiness | Description, acceptance criteria, size, scope, verification |
| Architecture | AIDLC Architect | Waived for small, low-risk stories. Otherwise an ADR with Context, Decision, and Consequences |
| Development | AIDLC Developer | Branch name that contains the story key. When work tracking is Jira, the key is a published Jira key such as PROJ-123 |
| QA | AIDLC QA | Tests recorded, evidence on every criterion, no open blocker or critical defect |
| Defects | AIDLC Defects | Reproduction, expected result, and actual result |
| Release | AIDLC Release | Pull request URL, green GitHub checks, QA still passing |

QA has no file-editing tool. The orchestrator and the release agent do not edit application code. Those tool lists are guidance in the agent file. The gate command is the check CI can fail on:

```bash
npx aidlc gate check --story .aidlc/stories/PROJ-123.json
```

Forward phase changes go through the same check:

```bash
npx aidlc story set --story .aidlc/stories/PROJ-123.json --phase development
```

Thresholds live in `.aidlc/aidlc.config.json`. The file copy does not overwrite that file, story files, or any agent file whose managed marker was removed. A later `aidlc init` updates the work-tracking and CI/CD sections when you answer the questions. Architecture notes are created only when the file is missing.

## Enterprise

`aidlc init` writes `.aidlc/enterprise.json`. That file is the engagement contract. It records the client, the program, and the owner, and it sets floors for the gates. The gate uses the stricter of the project config and those floors. A project cannot pass a story by lowering a threshold under the floor.

```bash
npx aidlc enterprise set --client "Northwind" --program "Cards" --owner "Sonata Delivery"
npx aidlc evidence --story .aidlc/stories/PROJ-123.json
npx aidlc audit
```

Once a client name is set, the release gate requires the evidence pack. The pack is `docs/releases/<key>.md`. It lists the story, the acceptance evidence, the defects, and the result of each phase gate. `.aidlc/audit.jsonl` appends a line for each gate check, phase move, evidence pack, and deploy attempt. Commit both with the repository. Keep tokens out of them.

## Domain skills

Phase skills run the gate. Domain skills are the senior judgment inside the current phase. They do not move the story and they do not deploy. `aidlc init` copies them to `.github/skills/<name>/SKILL.md`. The agent follows the skill whose description matches the change.

| Skill | What a senior in that work decides |
| --- | --- |
| `aidlc-product` | One outcome, the person, the scope, and how the team will know it worked |
| `aidlc-ux` | The flow, the words, and the empty, error, and success states |
| `aidlc-ui` | Screens built from the design system the product already has |
| `aidlc-accessibility` | Keyboard, names, focus, and WCAG 2.2 AA on the surfaces this story touches |
| `aidlc-angular` | Angular features in the style and version of the existing app |
| `aidlc-react` | React features in the style of the existing app |
| `aidlc-frontend` | Shared client judgment, and any UI stack other than Angular or React |
| `aidlc-api` | Compatible contracts, errors, paging, and idempotency |
| `aidlc-backend` | Transactions, timeouts, retries, and where business rules live |
| `aidlc-data` | Invariants, expand-then-contract migrations, and indexes |
| `aidlc-sql` | Queries that return the right rows, use a seek, and keep the transaction short |
| `aidlc-security` | Server-side authorization, input, secrets, and failing closed |
| `aidlc-testing` | Tests that fail when the promised behavior disappears |
| `aidlc-performance` | Changes justified by a measurement and a budget |
| `aidlc-observability` | Logs, metrics, and traces through the stack the project already runs |
| `aidlc-reliability` | Timeouts, duplicates, rollout, rollback, and degradation |
| `aidlc-delivery` | Artifact, environment, migration order, and rollback. Dispatch stays `aidlc deploy run` |
| `aidlc-cicd` | Build, test, and promote on the GitHub Actions, Azure DevOps, or AWS pipeline this repo already uses |
| `aidlc-azure` | Azure services, managed identity, and Key Vault, using the stack already deployed |
| `aidlc-aws` | AWS services, IAM roles, and secrets, using the account and region already deployed |
| `aidlc-code-review` | Behavior and risk before QA |
| `aidlc-technical-writing` | The task a developer, operator, or API caller must now perform |
| `aidlc-enterprise` | Engagement floors, the audit log, and the release evidence pack |

## Work tracking

| System | What init stores in the project | What stays in the user environment |
| --- | --- | --- |
| Jira | `jira.projectKey`, `jira.issueType` | `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN` |
| GitHub Issues | the choice `workTracking.system` = `github` | `GITHUB_REPOSITORY`, `GITHUB_TOKEN` |
| Rally | workspace and project names | `RALLY_BASE_URL`, `RALLY_API_KEY`, `RALLY_WORKSPACE`, `RALLY_PROJECT` |

Jira calls use those environment variables. Rally and GitHub Issues are recorded so the agents follow the system the team picked. `aidlc story pull`, `push`, and `transition` call Jira.

```bash
npx aidlc story pull --key PROJ-123
npx aidlc story push --story .aidlc/stories/DRAFT-1.json
npx aidlc story transition --story .aidlc/stories/PROJ-123.json --name "In Progress"
```

Push on a draft creates the Jira issue and replaces the draft key with the key Jira returns. Pull refreshes summary, description, and status. It keeps local evidence, defects, and the ADR path. A Jira transition does not move the local phase. `aidlc story set --phase` does that, and it runs the gate.

## CI/CD

| System | What init stores in the project | What stays in the user environment |
| --- | --- | --- |
| GitHub Actions | `github.deployWorkflow`, `github.requiredChecks` | `GITHUB_REPOSITORY`, `GITHUB_TOKEN` |
| Azure DevOps | organization URL and project name | `AZURE_DEVOPS_ORG_URL`, `AZURE_DEVOPS_PROJECT`, `AZURE_DEVOPS_TOKEN` |
| AWS | region and profile name | `AWS_REGION`, `AWS_PROFILE`, or `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` |

`aidlc deploy run` dispatches the GitHub Actions workflow named in `github.deployWorkflow`. Azure DevOps and AWS credentials are the one-time machine setup for that choice. The deploy command does not call those services.

Set `github.requiredChecks` when only some checks should count. An empty required list means every check run on the branch must succeed. No check runs is a failure.

```bash
npx aidlc story evidence --story .aidlc/stories/PROJ-123.json --pr-url "https://github.com/org/repo/pull/10"
npx aidlc deploy check --story .aidlc/stories/PROJ-123.json --record
npx aidlc deploy run --story .aidlc/stories/PROJ-123.json
```

`deploy run` reads live checks and dispatches the configured workflow only when the release gate passes. Authentication uses the GitHub CLI when it is on PATH, otherwise `GITHUB_TOKEN`.

Add the example pull-request workflow with `npx aidlc init --workflow`. It is created only when `.github/workflows/aidlc-gate.yml` is absent.

## Commands

```bash
npx aidlc init
npx aidlc enterprise set --client "Northwind" --program "Cards" --owner "Sonata Delivery"
npx aidlc evidence --story .aidlc/stories/PROJ-123.json
npx aidlc audit
npx aidlc doctor
npx aidlc status
npx aidlc gate check --story .aidlc/stories/PROJ-123.json --phase qa
npx aidlc story new --title "Sign in with SSO"
npx aidlc --help
```

## Layout

```
.github/agents/        selectable VS Code agents
.github/skills/        procedures the agents load
.github/prompts/       slash commands
.github/instructions/  guardrails applied to the workspace
.vscode/settings.json  new Copilot chats start on the AIDLC agent
.aidlc/aidlc.config.json
.aidlc/enterprise.json engagement client and gate floors
.aidlc/audit.jsonl     gate, phase, evidence, and deploy events
.aidlc/project.json    existing or new project scan
.aidlc/stories/        story state, one JSON file per key
docs/architecture.md   created for an existing project
docs/releases/         release evidence packs
docs/adr/              decision records
AGENTS.md              the same guardrails for other coding agents
```
