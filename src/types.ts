export const PHASES = [
  "intake",
  "readiness",
  "architecture",
  "development",
  "qa",
  "defects",
  "release",
] as const;

export type Phase = (typeof PHASES)[number];

export const SIZES = ["XS", "S", "M", "L", "XL"] as const;

export type StorySize = (typeof SIZES)[number];

export const SEVERITIES = ["blocker", "critical", "major", "minor"] as const;

export type Severity = (typeof SEVERITIES)[number];

export const SIGNAL_NAMES = [
  "newApi",
  "newDataStore",
  "securitySensitive",
  "crossService",
] as const;

export type SignalName = (typeof SIGNAL_NAMES)[number];

export interface AcceptanceCriterion {
  id: string;
  statement: string;
  evidence?: string;
}

export interface StorySignals {
  newApi?: boolean;
  newDataStore?: boolean;
  securitySensitive?: boolean;
  crossService?: boolean;
}

export interface Defect {
  id: string;
  title: string;
  severity: Severity;
  status: "open" | "fixed" | "closed";
  reproduction: string;
  expected: string;
  actual: string;
}

export interface StoryEvidence {
  branch?: string;
  testsPassed?: boolean;
  checksPassed?: boolean;
  prUrl?: string;
  verificationNotes?: string;
}

export interface Story {
  key: string;
  title: string;
  phase: Phase;
  type: "story" | "bug" | "task";
  problem: string;
  users: string[];
  description: string;
  acceptanceCriteria: AcceptanceCriterion[];
  size: StorySize | "";
  dependencies: string[];
  outOfScope: string[];
  verification: string;
  signals: StorySignals;
  adrPath?: string;
  jiraStatus?: string;
  evidence: StoryEvidence;
  defects: Defect[];
}

export type WorkSystem = "jira" | "github" | "rally" | "";

export type CicdSystem = "github" | "azure-devops" | "aws" | "";

export interface GuardrailConfig {
  minTitleLength: number;
  minProblemLength: number;
  minDescriptionLength: number;
  minAcceptanceCriteria: number;
  minTextLength: number;
  architectureRequiredFor: StorySize[];
  blockingSeverities: Severity[];
  requireJiraKeyBeforeDevelopment: boolean;
}

export interface AidlcConfig {
  version: 1;
  workTracking: {
    system: WorkSystem;
  };
  cicd: {
    system: CicdSystem;
  };
  jira: {
    projectKey: string;
    issueType: string;
    baseUrlEnv: string;
    emailEnv: string;
    tokenEnv: string;
    statusMap: Record<string, Phase>;
  };
  rally: {
    baseUrlEnv: string;
    apiKeyEnv: string;
    workspaceEnv: string;
    projectEnv: string;
    workspace: string;
    project: string;
  };
  github: {
    repositoryEnv: string;
    tokenEnv: string;
    deployWorkflow: string;
    requiredChecks: string[];
  };
  azureDevops: {
    orgUrlEnv: string;
    projectEnv: string;
    tokenEnv: string;
    organizationUrl: string;
    project: string;
  };
  aws: {
    regionEnv: string;
    profileEnv: string;
    accessKeyIdEnv: string;
    secretAccessKeyEnv: string;
    region: string;
    profile: string;
  };
  guardrails: GuardrailConfig;
}

export interface GateResult {
  phase: Phase;
  status: "pass" | "fail" | "waived";
  blockers: string[];
  warnings: string[];
}
