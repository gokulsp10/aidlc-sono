import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { flag, hasFlag, type ParsedArgs } from "../args.js";
import { loadConfig, saveConfig } from "../config.js";
import { writeExistingProjectDocs } from "../scaffold/architecture.js";
import { detectProject, githubRepositoryFromGit } from "../scaffold/detect.js";
import { installProject } from "../scaffold/install.js";
import { selectAidlcAgent } from "../scaffold/vscode.js";
import {
  applySetup,
  applyUserEnvironment,
  environmentAssignments,
  powershellSetCommands,
  seedAnswers,
} from "../setup/environment.js";
import { answersFromFlags, createConsolePrompt, promptSetup } from "../setup/wizard.js";
import type { ProjectScan } from "../scaffold/detect.js";

export async function runInit(args: ParsedArgs, auto: boolean): Promise<number> {
  const target = resolve(flag(args, "target") ?? process.cwd());
  const dryRun = hasFlag(args, "dry-run");
  const report = installProject({
    target,
    workflow: hasFlag(args, "workflow"),
    dryRun,
  });
  const changed = report.written.length + report.updated.length;
  if (auto && changed === 0) {
    console.log("aidlc: project already has the current lifecycle files");
    return 0;
  }
  console.log(
    `aidlc: ${report.written.length} written, ${report.updated.length} updated, ${report.kept.length} kept`,
  );
  for (const file of [...report.written, ...report.updated]) {
    console.log(`  ${file}`);
  }
  if (auto || dryRun) {
    return 0;
  }

  const scan = detectProject(target);
  writeProjectRecord(target, scan);
  console.log(`Project: ${scan.name} (${scan.kind}, ${scan.sourceFiles} source files)`);
  if (scan.kind === "existing") {
    const docs = writeExistingProjectDocs(target, scan);
    if (docs.length > 0) {
      console.log("Architecture notes:");
      for (const file of docs) {
        console.log(`  ${file}`);
      }
    } else {
      console.log("Architecture notes already exist and were left in place.");
    }
  } else {
    console.log("No application source found. This is a new project. Start with /AIDLC intake.");
  }

  const agent = selectAidlcAgent(target);
  if (agent.skipped) {
    console.log(`${agent.settingsPath} is not plain JSON, so the AIDLC agent was not selected automatically.`);
  } else if (agent.changed) {
    console.log("New Copilot chats in this workspace start with the AIDLC agent.");
    console.log("Restart VS Code if a chat is already open.");
  }

  const detectedRepository = githubRepositoryFromGit(target);
  let answers = answersFromFlags(args, detectedRepository);
  const interactive =
    !hasFlag(args, "non-interactive") && Boolean(process.stdin.isTTY) && Boolean(process.stdout.isTTY);
  if (!answers && interactive) {
    const io = createConsolePrompt();
    try {
      answers = await promptSetup(io, detectedRepository, seedAnswers(loadConfig(target), detectedRepository));
    } finally {
      io.close();
    }
  }
  if (!answers) {
    console.log("Run aidlc init in a terminal to choose Jira, GitHub, Rally, and CI/CD.");
    return 0;
  }

  const config = applySetup(loadConfig(target), answers);
  saveConfig(target, config);
  const assignments = environmentAssignments(config, answers);
  console.log(`Work tracking: ${answers.workSystem}`);
  console.log(`CI/CD: ${answers.cicd}`);
  if (answers.cicd !== "github") {
    console.log("aidlc deploy run still dispatches a GitHub Actions workflow. Azure DevOps and AWS values stay on this machine for the team setup.");
  }
  if (assignments.length === 0) {
    console.log("No environment values were provided.");
    return 0;
  }
  console.log("One-time machine setup:");
  for (const command of powershellSetCommands(assignments)) {
    console.log(command);
  }
  if (!answers.applyEnv) {
    console.log("Those commands were not run. Re-run aidlc init and accept the prompt, or pass --apply-env true.");
    return 0;
  }
  applyUserEnvironment(assignments);
  console.log("Saved the values for this Windows user. Open a new terminal, then restart VS Code.");
  return 0;
}

function writeProjectRecord(root: string, scan: ProjectScan): void {
  const destination = join(root, ".aidlc", "project.json");
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(
    destination,
    `${JSON.stringify(
      {
        kind: scan.kind,
        name: scan.name,
        sourceFiles: scan.sourceFiles,
        languages: scan.languages,
        manifests: scan.manifests,
        topLevel: scan.topLevel,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
}
