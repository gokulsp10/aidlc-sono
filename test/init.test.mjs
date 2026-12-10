import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { defaultConfig } from "../dist/config.js";
import { detectProject } from "../dist/scaffold/detect.js";
import { architectureMarkdown, writeExistingProjectDocs } from "../dist/scaffold/architecture.js";
import { applySetup, emptyAnswers, powershellSetCommands } from "../dist/setup/environment.js";

const cli = join(import.meta.dirname, "..", "dist", "cli.js");

test("detection separates an existing tree from an empty folder", () => {
  const existing = mkdtempSync(join(tmpdir(), "aidlc-existing-"));
  const fresh = mkdtempSync(join(tmpdir(), "aidlc-new-"));
  try {
    mkdirSync(join(existing, "src"));
    writeFileSync(join(existing, "src", "app.ts"), "export const ready = true;\n");
    writeFileSync(join(existing, "package.json"), JSON.stringify({ name: "sample", dependencies: { leftpad: "1.0.0" } }));
    const scan = detectProject(existing);
    assert.equal(scan.kind, "existing");
    assert.equal(scan.name, "sample");
    assert.ok(scan.sourceFiles >= 1);
    assert.ok(scan.topLevel.includes("src"));
    assert.match(architectureMarkdown(scan), /```mermaid/);
    assert.match(architectureMarkdown(scan), /src/);

    writeFileSync(join(fresh, "package.json"), JSON.stringify({ name: "fresh" }));
    assert.equal(detectProject(fresh).kind, "new");
  } finally {
    rmSync(existing, { recursive: true, force: true });
    rmSync(fresh, { recursive: true, force: true });
  }
});

test("architecture notes are created once", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-docs-"));
  try {
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "app.py"), "print('ok')\n");
    const scan = detectProject(dir);
    const first = writeExistingProjectDocs(dir, scan);
    assert.ok(first.some((file) => file.endsWith("docs/architecture.md")));
    const architecture = join(dir, "docs", "architecture.md");
    writeFileSync(architecture, `${readFileSync(architecture, "utf8")}HAND EDIT\n`);
    assert.deepEqual(writeExistingProjectDocs(dir, scan), []);
    assert.match(readFileSync(architecture, "utf8"), /HAND EDIT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a blank workflow answer keeps the workflow already in config", () => {
  const config = defaultConfig();
  config.github.deployWorkflow = "deploy.yml";
  config.github.requiredChecks = ["build"];
  const answers = emptyAnswers();
  answers.workSystem = "jira";
  answers.cicd = "github";
  const kept = applySetup(config, answers);
  assert.equal(kept.github.deployWorkflow, "deploy.yml");
  assert.deepEqual(kept.github.requiredChecks, ["build"]);

  answers.deployWorkflowSpecified = true;
  answers.requiredChecksSpecified = true;
  answers.deployWorkflow = "";
  answers.requiredChecks = [];
  const cleared = applySetup(config, answers);
  assert.equal(cleared.github.deployWorkflow, "");
  assert.deepEqual(cleared.github.requiredChecks, []);
});

test("PowerShell commands escape single quotes", () => {
  assert.deepEqual(powershellSetCommands([{ name: "JIRA_API_TOKEN", value: "a'b" }]), [
    "[System.Environment]::SetEnvironmentVariable('JIRA_API_TOKEN', 'a''b', 'User')",
  ]);
});

test("init writes architecture notes and selects the AIDLC agent", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-init-"));
  try {
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "app.ts"), "export const ready = true;\n");
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "sample", dependencies: { leftpad: "1.0.0" } }),
    );
    const first = run(["init", "--target", dir, "--non-interactive"], dir);
    assert.equal(first.status, 0, first.stderr);
    assert.match(readFileSync(join(dir, "docs", "architecture.md"), "utf8"), /mermaid/);
    const project = JSON.parse(readFileSync(join(dir, ".aidlc", "project.json"), "utf8"));
    assert.equal(project.kind, "existing");
    const settings = JSON.parse(readFileSync(join(dir, ".vscode", "settings.json"), "utf8"));
    assert.equal(settings["chat.newSession.defaultMode"], "AIDLC");
    assert.equal(settings["github.copilot.chat.cli.customAgents.enabled"], true);
    assert.match(first.stdout, /Run aidlc init in a terminal/);

    const architecture = join(dir, "docs", "architecture.md");
    writeFileSync(architecture, `${readFileSync(architecture, "utf8")}HAND EDIT\n`);
    writeFileSync(
      join(dir, ".vscode", "settings.json"),
      `${JSON.stringify({ "chat.newSession.defaultMode": "Ask" }, null, 2)}\n`,
    );
    const second = run(["init", "--target", dir, "--non-interactive"], dir);
    assert.equal(second.status, 0, second.stderr);
    assert.match(readFileSync(architecture, "utf8"), /HAND EDIT/);
    assert.match(second.stdout, /left in place/);
    const kept = JSON.parse(readFileSync(join(dir, ".vscode", "settings.json"), "utf8"));
    assert.equal(kept["chat.newSession.defaultMode"], "Ask");
    assert.equal(kept["github.copilot.chat.cli.customAgents.enabled"], true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a new project skips architecture notes", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-green-"));
  try {
    const result = run(["init", "--target", dir, "--non-interactive"], dir);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, "docs", "architecture.md")), false);
    assert.match(result.stdout, /new project/);
    const project = JSON.parse(readFileSync(join(dir, ".aidlc", "project.json"), "utf8"));
    assert.equal(project.kind, "new");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("init records Jira and GitHub choices and leaves tokens out of the repo", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-secrets-"));
  try {
    const result = run(
      [
        "init",
        "--target",
        dir,
        "--non-interactive",
        "--work-system",
        "jira",
        "--jira-url",
        "https://example.atlassian.net",
        "--jira-email",
        "dev@example.com",
        "--jira-token",
        "a'b SECRET",
        "--jira-project",
        "PROJ",
        "--cicd",
        "github",
        "--github-repo",
        "acme/app",
        "--github-token",
        "gh-secret",
        "--deploy-workflow",
        "deploy.yml",
        "--required-checks",
        "build,test",
      ],
      dir,
    );
    assert.equal(result.status, 0, result.stderr);
    const config = JSON.parse(readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8"));
    assert.equal(config.workTracking.system, "jira");
    assert.equal(config.cicd.system, "github");
    assert.equal(config.jira.projectKey, "PROJ");
    assert.equal(config.github.deployWorkflow, "deploy.yml");
    assert.deepEqual(config.github.requiredChecks, ["build", "test"]);
    assert.equal(config.guardrails.requireJiraKeyBeforeDevelopment, true);
    const saved = readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8");
    assert.equal(saved.includes("a'b SECRET"), false);
    assert.equal(saved.includes("gh-secret"), false);
    assert.match(
      result.stdout,
      /\[System\.Environment\]::SetEnvironmentVariable\('JIRA_API_TOKEN', 'a''b SECRET', 'User'\)/,
    );
    assert.match(
      result.stdout,
      /\[System\.Environment\]::SetEnvironmentVariable\('GITHUB_TOKEN', 'gh-secret', 'User'\)/,
    );
    assert.match(result.stdout, /Those commands were not run/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Rally and Azure DevOps choices are stored without their secrets", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-rally-"));
  try {
    const result = run(
      [
        "init",
        "--target",
        dir,
        "--non-interactive",
        "--work-system",
        "rally",
        "--rally-workspace",
        "Platform",
        "--rally-project",
        "Checkout",
        "--rally-api-key",
        "rally-secret",
        "--cicd",
        "azure-devops",
        "--azure-org",
        "https://dev.azure.com/acme",
        "--azure-project",
        "App",
        "--azure-token",
        "azure-secret",
      ],
      dir,
    );
    assert.equal(result.status, 0, result.stderr);
    const config = JSON.parse(readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8"));
    assert.equal(config.workTracking.system, "rally");
    assert.equal(config.cicd.system, "azure-devops");
    assert.equal(config.rally.workspace, "Platform");
    assert.equal(config.rally.project, "Checkout");
    assert.equal(config.azureDevops.organizationUrl, "https://dev.azure.com/acme");
    assert.equal(config.azureDevops.project, "App");
    assert.equal(config.guardrails.requireJiraKeyBeforeDevelopment, false);
    const saved = readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8");
    assert.equal(saved.includes("rally-secret"), false);
    assert.equal(saved.includes("azure-secret"), false);
    assert.match(result.stdout, /RALLY_API_KEY', 'rally-secret'/);
    assert.match(result.stdout, /AZURE_DEVOPS_TOKEN', 'azure-secret'/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("AWS profile setup stores the region and profile name", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-aws-"));
  try {
    const result = run(
      [
        "init",
        "--target",
        dir,
        "--non-interactive",
        "--work-system",
        "github",
        "--github-repo",
        "acme/app",
        "--cicd",
        "aws",
        "--aws-region",
        "us-west-2",
        "--aws-profile",
        "dev",
      ],
      dir,
    );
    assert.equal(result.status, 0, result.stderr);
    const config = JSON.parse(readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8"));
    assert.equal(config.workTracking.system, "github");
    assert.equal(config.cicd.system, "aws");
    assert.equal(config.aws.region, "us-west-2");
    assert.equal(config.aws.profile, "dev");
    assert.equal(config.guardrails.requireJiraKeyBeforeDevelopment, false);
    assert.match(result.stdout, /AWS_REGION', 'us-west-2'/);
    assert.match(result.stdout, /AWS_PROFILE', 'dev'/);
    assert.match(result.stdout, /GitHub Actions/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an unknown work system is a usage error", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-usage-"));
  try {
    const result = run(["init", "--target", dir, "--work-system", "monday"], dir);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /work-system/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("commented VS Code settings are left untouched", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-jsonc-"));
  try {
    mkdirSync(join(dir, ".vscode"));
    const settings = join(dir, ".vscode", "settings.json");
    writeFileSync(settings, "{\n  // keep this comment\n  \"editor.fontSize\": 14\n}\n");
    const result = run(["init", "--target", dir, "--non-interactive"], dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(settings, "utf8"), /keep this comment/);
    assert.match(result.stdout, /not plain JSON/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function run(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, GIT_CEILING_DIRECTORIES: cwd },
  });
}
