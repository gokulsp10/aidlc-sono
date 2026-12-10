import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import type { ParsedArgs } from "../args.js";
import { flag } from "../args.js";
import { AidlcError } from "../errors.js";
import { emptyAnswers, type SetupAnswers } from "./environment.js";

export interface PromptIO {
  ask(question: string, fallback?: string): Promise<string>;
  choose(question: string, options: { id: string; label: string }[], fallback: string): Promise<string>;
  confirm(question: string, fallback?: boolean): Promise<boolean>;
  close(): void;
}

const WORK_OPTIONS = [
  { id: "jira", label: "Jira" },
  { id: "github", label: "GitHub Issues" },
  { id: "rally", label: "Rally" },
];

const CICD_OPTIONS = [
  { id: "github", label: "GitHub Actions" },
  { id: "azure-devops", label: "Azure DevOps" },
  { id: "aws", label: "AWS" },
];

export function answersFromFlags(args: ParsedArgs, detectedRepository: string): SetupAnswers | undefined {
  const work = flag(args, "work-system");
  const cicd = flag(args, "cicd");
  if (!work && !cicd) {
    return undefined;
  }
  const answers = emptyAnswers();
  answers.workSystem = parseWork(work ?? "jira");
  answers.cicd = parseCicd(cicd ?? "github");
  fill(answers, args, detectedRepository);
  answers.applyEnv = flag(args, "apply-env") === "true";
  return answers;
}

export async function promptSetup(
  io: PromptIO,
  detectedRepository: string,
  defaults: SetupAnswers,
): Promise<SetupAnswers> {
  const answers = { ...defaults };
  answers.workSystem = parseWork(
    await io.choose("How are work items tracked?", WORK_OPTIONS, answers.workSystem),
  );
  if (answers.workSystem === "jira") {
    answers.jiraBaseUrl = await io.ask("Jira site URL", answers.jiraBaseUrl || "https://yourcompany.atlassian.net");
    answers.jiraEmail = await io.ask("Jira account email", answers.jiraEmail);
    answers.jiraToken = await io.ask("Jira API token", answers.jiraToken);
    answers.jiraProjectKey = await io.ask("Jira project key", answers.jiraProjectKey);
    answers.jiraIssueType = await io.ask("Jira issue type", answers.jiraIssueType || "Story");
  } else if (answers.workSystem === "github") {
    answers.githubRepository = await io.ask(
      "GitHub repository (owner/name)",
      answers.githubRepository || detectedRepository,
    );
  } else {
    answers.rallyBaseUrl = await io.ask("Rally base URL", answers.rallyBaseUrl);
    answers.rallyWorkspace = await io.ask("Rally workspace", answers.rallyWorkspace);
    answers.rallyProject = await io.ask("Rally project", answers.rallyProject);
    answers.rallyApiKey = await io.ask("Rally API key", answers.rallyApiKey);
  }

  answers.cicd = parseCicd(await io.choose("Where does CI/CD run?", CICD_OPTIONS, answers.cicd));
  if (answers.cicd === "github") {
    answers.githubRepository = await io.ask(
      "GitHub repository (owner/name)",
      answers.githubRepository || detectedRepository,
    );
    answers.deployWorkflow = await io.ask(
      "Deploy workflow file name (blank skips deploy until you set one)",
      answers.deployWorkflow,
    );
    const checks = await io.ask(
      "Required GitHub check names, comma separated (blank means every check)",
      answers.requiredChecks.join(","),
    );
    answers.requiredChecks = splitList(checks);
    answers.deployWorkflowSpecified = true;
    answers.requiredChecksSpecified = true;
    answers.githubToken = await io.ask(
      "GitHub token (blank uses gh auth login)",
      answers.githubToken,
    );
  } else if (answers.cicd === "azure-devops") {
    answers.azureOrgUrl = await io.ask(
      "Azure DevOps organization URL",
      answers.azureOrgUrl || "https://dev.azure.com/your-org",
    );
    answers.azureProject = await io.ask("Azure DevOps project", answers.azureProject);
    answers.azureToken = await io.ask("Azure DevOps personal access token", answers.azureToken);
  } else {
    answers.awsRegion = await io.ask("AWS region", answers.awsRegion || "us-east-1");
    answers.awsProfile = await io.ask("AWS profile name (blank uses access keys)", answers.awsProfile);
    if (!answers.awsProfile) {
      answers.awsAccessKeyId = await io.ask("AWS access key id", answers.awsAccessKeyId);
      answers.awsSecretAccessKey = await io.ask("AWS secret access key", answers.awsSecretAccessKey);
    }
  }
  answers.applyEnv = await io.confirm(
    "Save these values as User environment variables on this machine now?",
    true,
  );
  return answers;
}

export function createConsolePrompt(): PromptIO {
  const rl = readline.createInterface({ input, output });
  return {
    async ask(question: string, fallback = ""): Promise<string> {
      const hint = fallback ? ` [${fallback}]` : "";
      const reply = (await rl.question(`${question}${hint}: `)).trim();
      return reply || fallback;
    },
    async choose(question, options, fallback): Promise<string> {
      const lines = options.map((option, index) => `  ${index + 1}. ${option.label}`).join("\n");
      const fallbackIndex = Math.max(
        0,
        options.findIndex((option) => option.id === fallback),
      );
      const reply = (
        await rl.question(`${question}\n${lines}\nChoice [${fallbackIndex + 1}]: `)
      ).trim();
      if (!reply) {
        return options[fallbackIndex]?.id ?? options[0].id;
      }
      const index = Number(reply);
      if (Number.isInteger(index) && options[index - 1]) {
        return options[index - 1].id;
      }
      const match = options.find((option) => option.id === reply || option.label.toLowerCase() === reply.toLowerCase());
      return match?.id ?? options[fallbackIndex]?.id ?? options[0].id;
    },
    async confirm(question: string, fallback = true): Promise<boolean> {
      const hint = fallback ? "Y/n" : "y/N";
      const reply = (await rl.question(`${question} [${hint}]: `)).trim().toLowerCase();
      if (!reply) {
        return fallback;
      }
      return reply === "y" || reply === "yes";
    },
    close() {
      rl.close();
    },
  };
}

function fill(answers: SetupAnswers, args: ParsedArgs, detectedRepository: string): void {
  answers.jiraBaseUrl = flag(args, "jira-url") ?? answers.jiraBaseUrl;
  answers.jiraEmail = flag(args, "jira-email") ?? answers.jiraEmail;
  answers.jiraToken = flag(args, "jira-token") ?? answers.jiraToken;
  answers.jiraProjectKey = flag(args, "jira-project") ?? answers.jiraProjectKey;
  answers.jiraIssueType = flag(args, "jira-issue-type") ?? answers.jiraIssueType;
  answers.githubRepository = flag(args, "github-repo") ?? detectedRepository;
  answers.githubToken = flag(args, "github-token") ?? "";
  answers.rallyBaseUrl = flag(args, "rally-url") ?? answers.rallyBaseUrl;
  answers.rallyApiKey = flag(args, "rally-api-key") ?? "";
  answers.rallyWorkspace = flag(args, "rally-workspace") ?? "";
  answers.rallyProject = flag(args, "rally-project") ?? "";
  const workflow = flag(args, "deploy-workflow");
  if (workflow !== undefined) {
    answers.deployWorkflow = workflow;
    answers.deployWorkflowSpecified = true;
  }
  const checks = flag(args, "required-checks");
  if (checks !== undefined) {
    answers.requiredChecks = splitList(checks);
    answers.requiredChecksSpecified = true;
  }
  answers.azureOrgUrl = flag(args, "azure-org") ?? "";
  answers.azureProject = flag(args, "azure-project") ?? "";
  answers.azureToken = flag(args, "azure-token") ?? "";
  answers.awsRegion = flag(args, "aws-region") ?? "";
  answers.awsProfile = flag(args, "aws-profile") ?? "";
  answers.awsAccessKeyId = flag(args, "aws-access-key-id") ?? "";
  answers.awsSecretAccessKey = flag(args, "aws-secret-access-key") ?? "";
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseWork(value: string): SetupAnswers["workSystem"] {
  if (value === "jira" || value === "github" || value === "rally") {
    return value;
  }
  throw new AidlcError("--work-system must be jira, github, or rally.", 2);
}

function parseCicd(value: string): SetupAnswers["cicd"] {
  if (value === "github" || value === "azure-devops" || value === "aws") {
    return value;
  }
  throw new AidlcError("--cicd must be github, azure-devops, or aws.", 2);
}
