import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AidlcError } from "./errors.js";
import {
  type AidlcConfig,
  type CicdSystem,
  PHASES,
  type Phase,
  SEVERITIES,
  type Severity,
  SIZES,
  type StorySize,
  type WorkSystem,
} from "./types.js";

export function defaultConfig(): AidlcConfig {
  return {
    version: 1,
    workTracking: {
      system: "",
    },
    cicd: {
      system: "",
    },
    jira: {
      projectKey: "",
      issueType: "Story",
      baseUrlEnv: "JIRA_BASE_URL",
      emailEnv: "JIRA_EMAIL",
      tokenEnv: "JIRA_API_TOKEN",
      statusMap: {
        "To Do": "readiness",
        "In Progress": "development",
        "In Review": "qa",
        Done: "release",
      },
    },
    rally: {
      baseUrlEnv: "RALLY_BASE_URL",
      apiKeyEnv: "RALLY_API_KEY",
      workspaceEnv: "RALLY_WORKSPACE",
      projectEnv: "RALLY_PROJECT",
      workspace: "",
      project: "",
    },
    github: {
      repositoryEnv: "GITHUB_REPOSITORY",
      tokenEnv: "GITHUB_TOKEN",
      deployWorkflow: "",
      requiredChecks: [],
    },
    azureDevops: {
      orgUrlEnv: "AZURE_DEVOPS_ORG_URL",
      projectEnv: "AZURE_DEVOPS_PROJECT",
      tokenEnv: "AZURE_DEVOPS_TOKEN",
      organizationUrl: "",
      project: "",
    },
    aws: {
      regionEnv: "AWS_REGION",
      profileEnv: "AWS_PROFILE",
      accessKeyIdEnv: "AWS_ACCESS_KEY_ID",
      secretAccessKeyEnv: "AWS_SECRET_ACCESS_KEY",
      region: "",
      profile: "",
    },
    guardrails: {
      minTitleLength: 8,
      minProblemLength: 40,
      minDescriptionLength: 40,
      minAcceptanceCriteria: 2,
      minTextLength: 15,
      architectureRequiredFor: ["L", "XL"],
      blockingSeverities: ["blocker", "critical"],
      requireJiraKeyBeforeDevelopment: true,
    },
  };
}

export function configPath(projectRoot: string): string {
  return join(projectRoot, ".aidlc", "aidlc.config.json");
}

export function saveConfig(projectRoot: string, config: AidlcConfig): void {
  writeFileSync(configPath(projectRoot), `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

export function loadConfig(projectRoot: string): AidlcConfig {
  const file = configPath(projectRoot);
  if (!existsSync(file)) {
    throw new AidlcError(
      "AIDLC is not installed in this project. Run aidlc init.",
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new AidlcError(`Could not parse ${file}.`);
  }
  return mergeConfig(defaultConfig(), raw);
}

export function mergeConfig(base: AidlcConfig, raw: unknown): AidlcConfig {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new AidlcError("aidlc.config.json must be a JSON object.");
  }
  const value = raw as {
    workTracking?: Partial<AidlcConfig["workTracking"]>;
    cicd?: Partial<AidlcConfig["cicd"]>;
    jira?: Partial<AidlcConfig["jira"]>;
    rally?: Partial<AidlcConfig["rally"]>;
    github?: Partial<AidlcConfig["github"]>;
    azureDevops?: Partial<AidlcConfig["azureDevops"]>;
    aws?: Partial<AidlcConfig["aws"]>;
    guardrails?: Partial<AidlcConfig["guardrails"]>;
  };

  const statusMap = {
    ...base.jira.statusMap,
    ...(value.jira?.statusMap ?? {}),
  };
  for (const [status, phase] of Object.entries(statusMap)) {
    if (!PHASES.includes(phase as Phase)) {
      throw new AidlcError(`Jira status "${status}" maps to an unknown phase "${String(phase)}".`);
    }
  }

  const sizes = value.guardrails?.architectureRequiredFor ?? base.guardrails.architectureRequiredFor;
  for (const size of sizes) {
    if (!SIZES.includes(size)) {
      throw new AidlcError(`architectureRequiredFor contains unknown size "${String(size)}".`);
    }
  }

  const severities = value.guardrails?.blockingSeverities ?? base.guardrails.blockingSeverities;
  for (const severity of severities) {
    if (!SEVERITIES.includes(severity)) {
      throw new AidlcError(`blockingSeverities contains unknown severity "${String(severity)}".`);
    }
  }

  return {
    version: 1,
    workTracking: {
      system: workSystem(value.workTracking?.system, base.workTracking.system),
    },
    cicd: {
      system: cicdSystem(value.cicd?.system, base.cicd.system),
    },
    jira: {
      ...base.jira,
      ...value.jira,
      statusMap: statusMap as Record<string, Phase>,
    },
    rally: {
      ...base.rally,
      ...value.rally,
    },
    github: {
      ...base.github,
      ...value.github,
      requiredChecks: value.github?.requiredChecks ?? base.github.requiredChecks,
    },
    azureDevops: {
      ...base.azureDevops,
      ...value.azureDevops,
    },
    aws: {
      ...base.aws,
      ...value.aws,
    },
    guardrails: {
      ...base.guardrails,
      ...value.guardrails,
      architectureRequiredFor: sizes as StorySize[],
      blockingSeverities: severities as Severity[],
    },
  };
}

function workSystem(value: string | undefined, fallback: WorkSystem): WorkSystem {
  const candidate = value ?? fallback;
  if (candidate === "" || candidate === "jira" || candidate === "github" || candidate === "rally") {
    return candidate;
  }
  throw new AidlcError(`workTracking.system "${candidate}" is invalid. Use jira, github, or rally.`);
}

function cicdSystem(value: string | undefined, fallback: CicdSystem): CicdSystem {
  const candidate = value ?? fallback;
  if (
    candidate === "" ||
    candidate === "github" ||
    candidate === "azure-devops" ||
    candidate === "aws"
  ) {
    return candidate;
  }
  throw new AidlcError(
    `cicd.system "${candidate}" is invalid. Use github, azure-devops, or aws.`,
  );
}
