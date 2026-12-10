#!/usr/bin/env node
import { hasFlag, parseArgs } from "./args.js";
import { runAudit } from "./commands/audit.js";
import { runCommands } from "./commands/catalog.js";
import { runDeploy } from "./commands/deploy.js";
import { runDoctor } from "./commands/doctor.js";
import { runEnterprise } from "./commands/enterprise.js";
import { runEvidence } from "./commands/evidence.js";
import { runGate } from "./commands/gate.js";
import { runInit } from "./commands/init.js";
import { runStatus } from "./commands/status.js";
import { runStory } from "./commands/story.js";
import { runWork } from "./commands/work.js";
import { AidlcError } from "./errors.js";
import { packageVersion } from "./paths.js";

const HELP = `aidlc ${packageVersion()}

Install and run the AI software development lifecycle in a project.

  aidlc init [--workflow] [--dry-run] [--target <dir>] [--non-interactive]
      [--work-system jira|github|rally] [--cicd github|azure-devops|aws]
      [--jira-url <url>] [--jira-email <email>] [--jira-token <token>]
      [--jira-project <key>] [--jira-issue-type <name>]
      [--github-repo owner/name] [--github-token <token>] [--deploy-workflow <file>]
      [--required-checks build,test] [--rally-url <url>] [--rally-api-key <key>]
      [--rally-workspace <name>] [--rally-project <name>]
      [--azure-org <url>] [--azure-project <name>] [--azure-token <token>]
      [--aws-region <region>] [--aws-profile <name>]
      [--aws-access-key-id <id>] [--aws-secret-access-key <secret>]
      [--apply-env true]
  aidlc update
  aidlc commands
  aidlc work mine
  aidlc doctor
  aidlc status [--json]
  aidlc enterprise show
  aidlc enterprise set --client <name> [--program <name>] [--owner <name>]
  aidlc evidence --story <file>
  aidlc audit [--json]
  aidlc gate check --story <file> [--phase <phase>] [--json]
  aidlc story new --title <text> [--type story|bug|task]
  aidlc story set --story <file> [--title] [--problem] [--description] [--size]
      [--verification] [--key] [--phase] [--adr] [--user] [--criterion]
      [--dependency] [--out-of-scope] [--signal name=true]
  aidlc story evidence --story <file> [--branch] [--pr-url]
      [--tests-passed true|false] [--checks-passed true|false]
  aidlc story ac --story <file> --id <id> --evidence <text>
  aidlc story defect --story <file> --title <text> --severity <severity>
      --reproduction <text> --expected <text> --actual <text>
  aidlc story resolve --story <file> --id <id> --status open|fixed|closed
  aidlc story pull --key <KEY>
  aidlc story push --story <file>
  aidlc story transition --story <file> --name <jira status>
  aidlc deploy check --story <file> [--ref <branch>] [--record]
  aidlc deploy run --story <file> [--ref <branch>]

Phases: intake, readiness, architecture, development, qa, defects, release.
Forward phase changes pass the destination gate. The release deploy is refused when that gate fails.
`;

export async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  const command = args.positionals[0];
  if (hasFlag(args, "version")) {
    console.log(packageVersion());
    return 0;
  }
  if (!command || command === "help" || hasFlag(args, "help")) {
    console.log(HELP);
    return 0;
  }

  switch (command) {
    case "init":
    case "update":
      return runInit(args, hasFlag(args, "auto"));
    case "commands":
      return runCommands();
    case "work":
      return runWork(args, process.cwd());
    case "doctor":
      return runDoctor(process.cwd());
    case "status":
      return runStatus(process.cwd(), hasFlag(args, "json"));
    case "enterprise":
      return runEnterprise(args, process.cwd());
    case "evidence":
      return runEvidence(args, process.cwd());
    case "audit":
      return runAudit(args, process.cwd());
    case "gate":
      return runGate(args, process.cwd());
    case "story":
      return runStory(args, process.cwd());
    case "deploy":
      return runDeploy(args, process.cwd());
    default:
      console.log(HELP);
      return 2;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exit(code);
  },
  (error: unknown) => {
    if (error instanceof AidlcError) {
      console.error(error.message);
      process.exit(error.exitCode);
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    if (process.env.AIDLC_DEBUG === "1" && error instanceof Error) {
      console.error(error.stack);
    }
    process.exit(1);
  },
);
