import { spawnSync } from "node:child_process";
import { AidlcError } from "../errors.js";

export interface CheckResult {
  passed: boolean;
  lines: string[];
}

export interface GitHubIssueItem {
  number: number;
  title: string;
  state: string;
  labels: string[];
}

export interface GitHubClient {
  check(ref: string): Promise<CheckResult>;
  dispatch(workflow: string, ref: string): Promise<void>;
  assigned(): Promise<GitHubIssueItem[]>;
}

interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
}

export function commandExists(command: string): boolean {
  const result = spawnSync(command, ["--version"], {
    encoding: "utf8",
    windowsHide: true,
  });
  return result.status === 0;
}

export function createGitHubClient(options: {
  cwd: string;
  env: NodeJS.ProcessEnv;
  repositoryEnv: string;
  tokenEnv: string;
  requiredChecks: string[];
  fetchImpl?: typeof fetch;
  useGh?: boolean;
}): GitHubClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const useGh = options.useGh ?? commandExists("gh");

  function repository(): string {
    const fromEnv = options.env[options.repositoryEnv] || options.env.GITHUB_REPOSITORY;
    if (fromEnv) {
      return requireRepo(fromEnv);
    }
    const result = spawnSync(
      "gh",
      ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"],
      { cwd: options.cwd, encoding: "utf8", windowsHide: true },
    );
    if (result.status !== 0) {
      throw new AidlcError(
        "Could not resolve the GitHub repository. Set GITHUB_REPOSITORY or run this from a checkout authenticated with gh.",
      );
    }
    return requireRepo(result.stdout.trim());
  }

  async function checkRuns(ref: string): Promise<CheckRun[]> {
    const repo = repository();
    const route = `repos/${repo}/commits/${encodeURIComponent(ref)}/check-runs`;
    if (useGh) {
      const result = spawnSync("gh", ["api", route], {
        cwd: options.cwd,
        encoding: "utf8",
        windowsHide: true,
      });
      if (result.status !== 0) {
        throw new AidlcError((result.stderr || result.stdout || "gh api failed").trim());
      }
      return readCheckRuns(JSON.parse(result.stdout) as { check_runs?: CheckRun[] });
    }

    const token = options.env[options.tokenEnv] || options.env.GH_TOKEN;
    if (!token) {
      throw new AidlcError(
        `GitHub CLI is not available and ${options.tokenEnv} is not set.`,
      );
    }
    const response = await fetchImpl(`https://api.github.com/${route}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.text();
    if (!response.ok) {
      throw new AidlcError(`GitHub ${response.status}: ${body.slice(0, 500)}`);
    }
    return readCheckRuns(JSON.parse(body) as { check_runs?: CheckRun[] });
  }

  return {
    async check(ref: string): Promise<CheckResult> {
      return judgeChecks(await checkRuns(ref), options.requiredChecks);
    },
    async dispatch(workflow: string, ref: string): Promise<void> {
      const repo = repository();
      if (useGh) {
        const result = spawnSync("gh", ["workflow", "run", workflow, "--ref", ref], {
          cwd: options.cwd,
          encoding: "utf8",
          windowsHide: true,
        });
        if (result.status !== 0) {
          throw new AidlcError((result.stderr || result.stdout || "gh workflow run failed").trim());
        }
        return;
      }
      const token = options.env[options.tokenEnv] || options.env.GH_TOKEN;
      if (!token) {
        throw new AidlcError(`GitHub CLI is not available and ${options.tokenEnv} is not set.`);
      }
      const response = await fetchImpl(
        `https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ref }),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) {
        throw new AidlcError(`GitHub ${response.status}: ${(await response.text()).slice(0, 500)}`);
      }
    },
    async assigned(): Promise<GitHubIssueItem[]> {
      const repo = repository();
      if (useGh) {
        const result = spawnSync(
          "gh",
          ["issue", "list", "--repo", repo, "--assignee", "@me", "--state", "open", "--limit", "50", "--json", "number,title,state,labels"],
          { cwd: options.cwd, encoding: "utf8", windowsHide: true },
        );
        if (result.status !== 0) {
          throw new AidlcError((result.stderr || result.stdout || "gh issue list failed").trim());
        }
        return readIssueItems(JSON.parse(result.stdout) as unknown[]);
      }
      const token = options.env[options.tokenEnv] || options.env.GH_TOKEN;
      if (!token) {
        throw new AidlcError(`GitHub CLI is not available and ${options.tokenEnv} is not set.`);
      }
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      };
      const userResponse = await fetchImpl("https://api.github.com/user", {
        headers,
        signal: AbortSignal.timeout(20000),
      });
      const userBody = await userResponse.text();
      if (!userResponse.ok) {
        throw new AidlcError(`GitHub ${userResponse.status}: ${userBody.slice(0, 500)}`);
      }
      const login = (JSON.parse(userBody) as { login?: string }).login;
      if (!login) {
        throw new AidlcError("GitHub did not return the signed-in user.");
      }
      const issueResponse = await fetchImpl(
        `https://api.github.com/repos/${repo}/issues?state=open&assignee=${encodeURIComponent(login)}&per_page=50`,
        { headers, signal: AbortSignal.timeout(20000) },
      );
      const issueBody = await issueResponse.text();
      if (!issueResponse.ok) {
        throw new AidlcError(`GitHub ${issueResponse.status}: ${issueBody.slice(0, 500)}`);
      }
      return readIssueItems(JSON.parse(issueBody) as unknown[]);
    },
  };
}

function readIssueItems(value: unknown[]): GitHubIssueItem[] {
  return value
    .filter((item) => item && typeof item === "object" && !("pull_request" in item))
    .map((item) => {
      const issue = item as {
        number?: number;
        title?: string;
        state?: string;
        labels?: { name?: string }[];
      };
      return {
        number: issue.number ?? 0,
        title: issue.title ?? "",
        state: issue.state ?? "open",
        labels: (issue.labels ?? []).map((label) => label.name ?? "").filter(Boolean),
      };
    });
}

export function judgeChecks(runs: CheckRun[], requiredChecks: string[]): CheckResult {
  if (runs.length === 0) {
    return { passed: false, lines: ["No GitHub check runs found for this ref."] };
  }
  const relevant =
    requiredChecks.length === 0
      ? runs
      : requiredChecks.map((name) => {
          const found = runs.find((run) => run.name === name);
          return found ?? { name, status: "missing", conclusion: null };
        });
  const lines = relevant.map((run) => `${run.name}: ${run.status}${run.conclusion ? `/${run.conclusion}` : ""}`);
  const passed = relevant.every((run) => run.status === "completed" && run.conclusion === "success");
  if (!passed) {
    lines.push("Required checks have not all succeeded.");
  }
  return { passed, lines };
}

function readCheckRuns(payload: { check_runs?: CheckRun[] }): CheckRun[] {
  return payload.check_runs ?? [];
}

function requireRepo(repo: string): string {
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
    throw new AidlcError(`Unrecognized repository "${repo}". Expected owner/name.`);
  }
  return repo;
}
