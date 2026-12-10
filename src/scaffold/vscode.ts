import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const AGENT_SETTINGS: Record<string, unknown> = {
  "chat.agent.enabled": true,
  "chat.useAgentsMdFile": true,
  "github.copilot.chat.cli.customAgents.enabled": true,
  "github.copilot.chat.organizationCustomAgents.enabled": true,
  "chat.newSession.defaultMode": "AIDLC",
};

export function selectAidlcAgent(projectRoot: string): { settingsPath: string; changed: boolean; skipped: boolean } {
  const settingsPath = join(projectRoot, ".vscode", "settings.json");
  const current = readSettings(settingsPath);
  if (current === null) {
    return { settingsPath, changed: false, skipped: true };
  }
  let changed = false;
  for (const [key, value] of Object.entries(AGENT_SETTINGS)) {
    if (current[key] === undefined) {
      current[key] = value;
      changed = true;
    }
  }
  if (changed) {
    mkdirSync(dirname(settingsPath), { recursive: true });
    writeFileSync(settingsPath, `${JSON.stringify(current, null, 2)}\n`, "utf8");
  }
  return { settingsPath, changed, skipped: false };
}

function readSettings(file: string): Record<string, unknown> | null {
  if (!existsSync(file)) {
    return {};
  }
  const text = readFileSync(file, "utf8").trim();
  if (!text) {
    return {};
  }
  try {
    const parsed = JSON.parse(text) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}
