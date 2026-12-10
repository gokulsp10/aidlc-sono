import { loadConfig } from "../config.js";
import { readAudit } from "../enterprise/audit.js";
import { loadPolicy } from "../enterprise/policy.js";
import { commandExists } from "../integrations/github.js";
import { readStory } from "../lifecycle/story.js";
import { findProjectRoot, listStoryFiles } from "../project.js";
import { validateCustomization } from "../scaffold/validate.js";

export function runDoctor(cwd: string): number {
  const root = findProjectRoot(cwd);
  const validation = validateCustomization(root, "project");
  const lines: string[] = [];
  let failed = validation.errors.length > 0;

  if (validation.errors.length === 0) {
    lines.push("ok    agents, skills, prompts, and instructions");
  } else {
    for (const error of validation.errors) {
      lines.push(`error ${error}`);
    }
  }

  try {
    const config = loadConfig(root);
    lines.push("ok    config");
    const policy = loadPolicy(root);
    lines.push(`ok    enterprise: ${policy.publisher}`);
    if (policy.engagement.client.trim()) {
      lines.push(`ok    engagement client: ${policy.engagement.client}`);
    } else {
      lines.push("warn  engagement client is empty. Run aidlc enterprise set --client \"<name>\".");
    }
    lines.push(`ok    audit (${readAudit(root).length})`);
    lines.push(`ok    work tracking: ${config.workTracking.system || "not chosen"}`);
    lines.push(`ok    cicd: ${config.cicd.system || "not chosen"}`);
    if (config.workTracking.system === "rally") {
      reportEnv(lines, "Rally", [
        config.rally.baseUrlEnv,
        config.rally.apiKeyEnv,
        config.rally.workspaceEnv,
        config.rally.projectEnv,
      ]);
    } else if (config.workTracking.system === "github") {
      lines.push("ok    work items: GitHub Issues");
    } else {
      reportEnv(lines, "Jira", [config.jira.baseUrlEnv, config.jira.emailEnv, config.jira.tokenEnv]);
    }
    if (config.cicd.system === "azure-devops") {
      reportEnv(lines, "Azure DevOps", [
        config.azureDevops.orgUrlEnv,
        config.azureDevops.projectEnv,
        config.azureDevops.tokenEnv,
      ]);
      lines.push("warn  aidlc deploy run dispatches GitHub Actions. Azure DevOps values are stored for this machine.");
    } else if (config.cicd.system === "aws") {
      const missing: string[] = [];
      if (!process.env[config.aws.regionEnv]) {
        missing.push(config.aws.regionEnv);
      }
      const hasProfile = Boolean(process.env[config.aws.profileEnv]);
      const hasKeys = Boolean(process.env[config.aws.accessKeyIdEnv] && process.env[config.aws.secretAccessKeyEnv]);
      if (!hasProfile && !hasKeys) {
        missing.push(`${config.aws.profileEnv} or access keys`);
      }
      if (missing.length > 0) {
        lines.push(`warn  AWS environment missing: ${missing.join(", ")}`);
      } else {
        lines.push("ok    AWS environment");
      }
      lines.push("warn  aidlc deploy run dispatches GitHub Actions. AWS values are stored for this machine.");
    } else {
      const token = process.env[config.github.tokenEnv] || process.env.GH_TOKEN;
      if (!token && !commandExists("gh")) {
        lines.push("warn  GitHub CLI is not on PATH and no GitHub token is set");
      } else {
        lines.push("ok    GitHub authentication available");
      }
      if (!config.github.deployWorkflow) {
        lines.push("warn  github.deployWorkflow is empty, so aidlc deploy run will refuse to dispatch");
      }
    }
  } catch (error) {
    failed = true;
    lines.push(`error ${error instanceof Error ? error.message : "config failed"}`);
  }

  const stories = listStoryFiles(root);
  const storyErrors = stories.filter((file) => {
    try {
      readStory(file);
      return false;
    } catch (error) {
      lines.push(`error ${error instanceof Error ? error.message : file}`);
      return true;
    }
  });
  if (storyErrors.length > 0) {
    failed = true;
  } else {
    lines.push(`ok    stories (${stories.length})`);
  }

  console.log(lines.join("\n"));
  return failed ? 1 : 0;
}

function reportEnv(lines: string[], label: string, names: string[]): void {
  const missing = names.filter((name) => name && !process.env[name]);
  if (missing.length > 0) {
    lines.push(`warn  ${label} environment missing: ${missing.join(", ")}`);
    return;
  }
  lines.push(`ok    ${label} environment`);
}
