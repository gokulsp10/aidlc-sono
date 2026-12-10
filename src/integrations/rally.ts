import type { AidlcConfig } from "../types.js";
import { AidlcError } from "../errors.js";

export interface RallyItem {
  key: string;
  title: string;
  status: string;
  priority: string;
}

export function rallyCredentials(
  config: AidlcConfig,
  env: NodeJS.ProcessEnv,
): { baseUrl: string; apiKey: string; project: string } {
  const apiKey = env[config.rally.apiKeyEnv];
  if (!apiKey) {
    throw new AidlcError(`Missing Rally environment: ${config.rally.apiKeyEnv}.`);
  }
  const baseUrl = (env[config.rally.baseUrlEnv] || "https://rally1.rallydev.com").replace(/\/+$/, "");
  return { baseUrl, apiKey, project: config.rally.project };
}

export function createRallyClient(options: {
  baseUrl: string;
  apiKey: string;
  project: string;
  fetchImpl?: typeof fetch;
}): { search(): Promise<RallyItem[]> } {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    async search(): Promise<RallyItem[]> {
      const project = options.project.replaceAll('"', "");
      const query = project
        ? `(Project.Name = "${project}")`
        : `(ScheduleState != "Accepted")`;
      const path =
        `/slm/webservice/v2.0/hierarchicalrequirement?query=${encodeURIComponent(query)}` +
        "&order=Priority&pagesize=50&fetch=FormattedID,Name,ScheduleState,Priority";
      let response: Response;
      try {
        response = await fetchImpl(`${options.baseUrl}${path}`, {
          headers: { ZSESSIONID: options.apiKey, Accept: "application/json" },
          signal: AbortSignal.timeout(20000),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "request failed";
        throw new AidlcError(`Rally request failed: ${message}`);
      }
      const body = await response.text();
      if (!response.ok) {
        throw new AidlcError(`Rally ${response.status}: ${body.slice(0, 500)}`);
      }
      const payload = JSON.parse(body) as {
        QueryResult?: { Results?: { FormattedID?: string; Name?: string; ScheduleState?: string; Priority?: string }[] };
      };
      return (payload.QueryResult?.Results ?? []).map((item) => ({
        key: item.FormattedID ?? "",
        title: item.Name ?? "",
        status: item.ScheduleState ?? "",
        priority: item.Priority ?? "",
      }));
    },
  };
}
