import { spawnSync } from "node:child_process";
import type { AidlcConfig } from "../types.js";

export interface EnvAssignment {
  name: string;
  value: string;
}

export interface SetupAnswers {
  workSystem: "jira" | "github" | "rally";
  cicd: "github" | "azure-devops" | "aws";
  jiraBaseUrl: string;
  jiraEmail: string;
  jiraToken: string;
  jiraProjectKey: string;
  jiraIssueType: string;
  githubRepository: string;
  githubToken: string;
  rallyBaseUrl: string;
  rallyApiKey: string;
  rallyWorkspace: string;
  rallyProject: string;
  deployWorkflow: string;
  requiredChecks: string[];
  azureOrgUrl: string;
  azureProject: string;
  azureToken: string;
  awsRegion: string;
  awsProfile: string;
  awsAccessKeyId: string;
  awsSecretAccessKey: string;
  deployWorkflowSpecified: boolean;
  requiredChecksSpecified: boolean;
  applyEnv: boolean;
}

export function emptyAnswers(): SetupAnswers {
  return {
    workSystem: "jira",
    cicd: "github",
    jiraBaseUrl: "",
    jiraEmail: "",
    jiraToken: "",
    jiraProjectKey: "",
    jiraIssueType: "Story",
    githubRepository: "",
    githubToken: "",
    rallyBaseUrl: "https://rally1.rallydev.com",
    rallyApiKey: "",
    rallyWorkspace: "",
    rallyProject: "",
    deployWorkflow: "",
    requiredChecks: [],
    azureOrgUrl: "",
    azureProject: "",
    azureToken: "",
    awsRegion: "",
    awsProfile: "",
    awsAccessKeyId: "",
    awsSecretAccessKey: "",
    deployWorkflowSpecified: false,
    requiredChecksSpecified: false,
    applyEnv: false,
  };
}

export function seedAnswers(config: AidlcConfig, detectedRepository: string): SetupAnswers {
  const answers = emptyAnswers();
  if (
    config.workTracking.system === "jira" ||
    config.workTracking.system === "github" ||
    config.workTracking.system === "rally"
  ) {
    answers.workSystem = config.workTracking.system;
  }
  if (
    config.cicd.system === "github" ||
    config.cicd.system === "azure-devops" ||
    config.cicd.system === "aws"
  ) {
    answers.cicd = config.cicd.system;
  }
  answers.jiraProjectKey = config.jira.projectKey;
  answers.jiraIssueType = config.jira.issueType || "Story";
  answers.rallyWorkspace = config.rally.workspace;
  answers.rallyProject = config.rally.project;
  answers.githubRepository = detectedRepository || process.env[config.github.repositoryEnv] || "";
  answers.deployWorkflow = config.github.deployWorkflow;
  answers.requiredChecks = [...config.github.requiredChecks];
  answers.azureOrgUrl = config.azureDevops.organizationUrl;
  answers.azureProject = config.azureDevops.project;
  answers.awsRegion = config.aws.region;
  answers.awsProfile = config.aws.profile;
  return answers;
}

export function applySetup(config: AidlcConfig, answers: SetupAnswers): AidlcConfig {
  const next = structuredClone(config);
  next.workTracking.system = answers.workSystem;
  next.cicd.system = answers.cicd;
  next.guardrails.requireJiraKeyBeforeDevelopment = answers.workSystem === "jira";
  if (answers.workSystem === "jira") {
    next.jira.projectKey = keep(answers.jiraProjectKey, next.jira.projectKey);
    next.jira.issueType = keep(answers.jiraIssueType, next.jira.issueType);
  }
  if (answers.workSystem === "rally") {
    next.rally.workspace = keep(answers.rallyWorkspace, next.rally.workspace);
    next.rally.project = keep(answers.rallyProject, next.rally.project);
  }
  if (answers.cicd === "github") {
    if (answers.deployWorkflowSpecified) {
      next.github.deployWorkflow = answers.deployWorkflow.trim();
    } else if (answers.deployWorkflow.trim()) {
      next.github.deployWorkflow = answers.deployWorkflow.trim();
    }
    if (answers.requiredChecksSpecified) {
      next.github.requiredChecks = answers.requiredChecks;
    }
  }
  if (answers.cicd === "azure-devops") {
    next.azureDevops.organizationUrl = keep(answers.azureOrgUrl, next.azureDevops.organizationUrl);
    next.azureDevops.project = keep(answers.azureProject, next.azureDevops.project);
  }
  if (answers.cicd === "aws") {
    next.aws.region = keep(answers.awsRegion, next.aws.region);
    next.aws.profile = keep(answers.awsProfile, next.aws.profile);
  }
  return next;
}

export function environmentAssignments(config: AidlcConfig, answers: SetupAnswers): EnvAssignment[] {
  const pairs: EnvAssignment[] = [];
  const add = (name: string, value: string) => {
    if (value.trim()) {
      pairs.push({ name, value: value.trim() });
    }
  };
  if (answers.workSystem === "jira") {
    add(config.jira.baseUrlEnv, answers.jiraBaseUrl);
    add(config.jira.emailEnv, answers.jiraEmail);
    add(config.jira.tokenEnv, answers.jiraToken);
  }
  if (answers.workSystem === "github" || answers.cicd === "github") {
    add(config.github.repositoryEnv, answers.githubRepository);
    add(config.github.tokenEnv, answers.githubToken);
  }
  if (answers.workSystem === "rally") {
    add(config.rally.baseUrlEnv, answers.rallyBaseUrl);
    add(config.rally.apiKeyEnv, answers.rallyApiKey);
    add(config.rally.workspaceEnv, answers.rallyWorkspace);
    add(config.rally.projectEnv, answers.rallyProject);
  }
  if (answers.cicd === "azure-devops") {
    add(config.azureDevops.orgUrlEnv, answers.azureOrgUrl);
    add(config.azureDevops.projectEnv, answers.azureProject);
    add(config.azureDevops.tokenEnv, answers.azureToken);
  }
  if (answers.cicd === "aws") {
    add(config.aws.regionEnv, answers.awsRegion);
    add(config.aws.profileEnv, answers.awsProfile);
    add(config.aws.accessKeyIdEnv, answers.awsAccessKeyId);
    add(config.aws.secretAccessKeyEnv, answers.awsSecretAccessKey);
  }
  return pairs;
}

export function powershellSetCommands(assignments: EnvAssignment[]): string[] {
  return assignments.map(
    (assignment) =>
      `[System.Environment]::SetEnvironmentVariable('${escapePowerShell(assignment.name)}', '${escapePowerShell(assignment.value)}', 'User')`,
  );
}

export function applyUserEnvironment(assignments: EnvAssignment[]): void {
  for (const assignment of assignments) {
    process.env[assignment.name] = assignment.value;
  }
  if (assignments.length === 0 || process.platform !== "win32") {
    return;
  }
  const script = powershellSetCommands(assignments).join("; ");
  const result = spawnSync("powershell.exe", ["-NoProfile", "-Command", script], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || "Could not set user environment variables.").trim());
  }
}

function keep(value: string, current: string): string {
  const trimmed = value.trim();
  return trimmed || current;
}

function escapePowerShell(value: string): string {
  return value.replaceAll("'", "''");
}
