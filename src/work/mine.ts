import type { AidlcConfig } from "../types.js";
import { AidlcError } from "../errors.js";
import { createGitHubClient } from "../integrations/github.js";
import { createJiraClient, jiraCredentials } from "../integrations/jira.js";
import { createRallyClient, rallyCredentials } from "../integrations/rally.js";
import { bestPriority, priorityRank, sortWorkItems, type WorkItem } from "./items.js";

const SPRINT_JQL = "assignee = currentUser() AND sprint in openSprints() ORDER BY priority DESC";
const OPEN_JQL = "assignee = currentUser() AND resolution = Unresolved ORDER BY priority DESC";

export async function loadMine(
  config: AidlcConfig,
  env: NodeJS.ProcessEnv,
  cwd: string,
  fetchImpl?: typeof fetch,
): Promise<{ heading: string; items: WorkItem[] }> {
  if (config.workTracking.system === "github") {
    const client = createGitHubClient({
      cwd,
      env,
      repositoryEnv: config.github.repositoryEnv,
      tokenEnv: config.github.tokenEnv,
      requiredChecks: config.github.requiredChecks,
      fetchImpl,
      useGh: fetchImpl ? false : undefined,
    });
    const issues = await client.assigned();
    return {
      heading: "Open issues assigned to you, highest priority first",
      items: sortWorkItems(
        issues.map((issue) => {
          const priority = bestPriority(issue.labels);
          return {
            key: `#${issue.number}`,
            title: issue.title,
            status: issue.state,
            priority: priority.priority,
            rank: priority.rank,
          };
        }),
      ),
    };
  }
  if (config.workTracking.system === "rally") {
    const credentials = rallyCredentials(config, env);
    const items = await createRallyClient({ ...credentials, fetchImpl }).search();
    const scope = credentials.project ? `project ${credentials.project}` : "the configured workspace";
    return {
      heading: `Rally items in ${scope}, highest priority first`,
      items: sortWorkItems(items.map(toWorkItem)),
    };
  }
  const credentials = jiraCredentials(config, env);
  const client = createJiraClient({ ...credentials, fetchImpl });
  try {
    const items = await client.search(SPRINT_JQL);
    return { heading: "Current sprint, highest priority first", items: sortWorkItems(items.map(toWorkItem)) };
  } catch (error) {
    if (!(error instanceof AidlcError) || !/sprint|400/i.test(error.message)) {
      throw error;
    }
    const items = await client.search(OPEN_JQL);
    return {
      heading: "Open items assigned to you, highest priority first",
      items: sortWorkItems(items.map(toWorkItem)),
    };
  }
}

function toWorkItem(item: { key: string; title?: string; summary?: string; status: string; priority: string }): WorkItem {
  const priority = item.priority;
  return {
    key: item.key,
    title: item.title ?? item.summary ?? "",
    status: item.status,
    priority,
    rank: priorityRank(priority),
  };
}
