import type { AidlcConfig, Phase, Story } from "../types.js";
import { AidlcError } from "../errors.js";
import { adfToText, extractAcceptanceCriteria, markdownToAdf } from "./adf.js";

export interface JiraIssue {
  key: string;
  summary: string;
  status: string;
  descriptionText: string;
}

export interface JiraWorkItem {
  key: string;
  summary: string;
  status: string;
  priority: string;
}

export interface JiraClient {
  getIssue(key: string): Promise<JiraIssue>;
  createIssue(input: {
    projectKey: string;
    issueType: string;
    summary: string;
    description: string;
  }): Promise<{ key: string }>;
  updateIssue(key: string, input: { summary: string; description: string }): Promise<void>;
  transition(key: string, name: string): Promise<void>;
  search(jql: string): Promise<JiraWorkItem[]>;
}

export function jiraCredentials(
  config: AidlcConfig,
  env: NodeJS.ProcessEnv,
): { baseUrl: string; email: string; token: string } {
  const missing: string[] = [];
  const baseUrl = env[config.jira.baseUrlEnv];
  const email = env[config.jira.emailEnv];
  const token = env[config.jira.tokenEnv];
  if (!baseUrl) {
    missing.push(config.jira.baseUrlEnv);
  }
  if (!email) {
    missing.push(config.jira.emailEnv);
  }
  if (!token) {
    missing.push(config.jira.tokenEnv);
  }
  if (missing.length > 0 || !baseUrl || !email || !token) {
    throw new AidlcError(`Missing Jira environment: ${missing.join(", ")}.`);
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), email, token };
}

export function createJiraClient(options: {
  baseUrl: string;
  email: string;
  token: string;
  fetchImpl?: typeof fetch;
}): JiraClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const authorization = `Basic ${Buffer.from(`${options.email}:${options.token}`).toString("base64")}`;

  async function request(path: string, init: RequestInit = {}): Promise<unknown> {
    let response: Response;
    try {
      response = await fetchImpl(`${options.baseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: authorization,
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(20000),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "request failed";
      throw new AidlcError(`Jira request failed: ${message}`);
    }
    if (response.status === 204) {
      return null;
    }
    const body = await response.text();
    if (!response.ok) {
      throw new AidlcError(`Jira ${response.status} on ${path}: ${body.slice(0, 500)}`);
    }
    if (!body) {
      return null;
    }
    return JSON.parse(body) as unknown;
  }

  return {
    async getIssue(key: string): Promise<JiraIssue> {
      const payload = (await request(`/rest/api/3/issue/${encodeURIComponent(key)}`)) as {
        key?: string;
        fields?: { summary?: string; description?: unknown; status?: { name?: string } };
      };
      return {
        key: payload.key ?? key,
        summary: payload.fields?.summary ?? "",
        status: payload.fields?.status?.name ?? "",
        descriptionText: adfToText(payload.fields?.description),
      };
    },
    async createIssue(input): Promise<{ key: string }> {
      const payload = (await request("/rest/api/3/issue", {
        method: "POST",
        body: JSON.stringify({
          fields: {
            project: { key: input.projectKey },
            summary: input.summary,
            issuetype: { name: input.issueType },
            labels: ["aidlc"],
            description: markdownToAdf(input.description),
          },
        }),
      })) as { key?: string };
      if (!payload.key) {
        throw new AidlcError("Jira did not return an issue key.");
      }
      return { key: payload.key };
    },
    async updateIssue(key, input): Promise<void> {
      await request(`/rest/api/3/issue/${encodeURIComponent(key)}`, {
        method: "PUT",
        body: JSON.stringify({
          fields: {
            summary: input.summary,
            description: markdownToAdf(input.description),
          },
        }),
      });
    },
    async transition(key, name): Promise<void> {
      const payload = (await request(
        `/rest/api/3/issue/${encodeURIComponent(key)}/transitions`,
      )) as { transitions?: { id: string; name: string }[] };
      const match = (payload.transitions ?? []).find(
        (item) => item.name.toLowerCase() === name.toLowerCase(),
      );
      if (!match) {
        const available = (payload.transitions ?? []).map((item) => item.name).join(", ");
        throw new AidlcError(
          `Jira transition "${name}" was not found. Available: ${available || "none"}.`,
        );
      }
      await request(`/rest/api/3/issue/${encodeURIComponent(key)}/transitions`, {
        method: "POST",
        body: JSON.stringify({ transition: { id: match.id } }),
      });
    },
    async search(jql: string): Promise<JiraWorkItem[]> {
      const payload = (await request("/rest/api/3/search/jql", {
        method: "POST",
        body: JSON.stringify({
          jql,
          maxResults: 50,
          fields: ["summary", "status", "priority"],
        }),
      })) as {
        issues?: {
          key?: string;
          fields?: { summary?: string; status?: { name?: string }; priority?: { name?: string } };
        }[];
      };
      return (payload.issues ?? []).map((issue) => ({
        key: issue.key ?? "",
        summary: issue.fields?.summary ?? "",
        status: issue.fields?.status?.name ?? "",
        priority: issue.fields?.priority?.name ?? "",
      }));
    },
  };
}

export function applyJiraIssue(story: Story, issue: JiraIssue, config: AidlcConfig): Story {
  const next: Story = {
    ...story,
    key: issue.key,
    title: issue.summary || story.title,
    description: issue.descriptionText || story.description,
    jiraStatus: issue.status,
  };
  const mapped = config.jira.statusMap[issue.status];
  if (mapped) {
    next.phase = mapped satisfies Phase;
  }
  if (next.acceptanceCriteria.length === 0) {
    next.acceptanceCriteria = extractAcceptanceCriteria(issue.descriptionText);
  }
  return next;
}

export function storyDescription(story: Story): string {
  const criteria = story.acceptanceCriteria
    .map((criterion) => `- ${criterion.statement}`)
    .join("\n");
  return [
    story.problem ? `## Problem\n\n${story.problem}` : "",
    story.description ? `## Description\n\n${story.description}` : "",
    criteria ? `## Acceptance criteria\n\n${criteria}` : "",
    story.verification ? `## Verification\n\n${story.verification}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
