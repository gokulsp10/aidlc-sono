import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadConfig } from "./config.js";
import { evidencePackPath } from "./enterprise/evidence.js";
import { applyFloors, evidencePackRequired, loadPolicy } from "./enterprise/policy.js";
import type { GateOptions } from "./lifecycle/gates.js";
import { resolveInside } from "./paths.js";
import type { AidlcConfig, Story } from "./types.js";

export function findProjectRoot(start: string): string {
  let dir = resolve(start);
  while (true) {
    if (existsSync(join(dir, ".aidlc", "aidlc.config.json"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      return resolve(start);
    }
    dir = parent;
  }
}

export function listStoryFiles(projectRoot: string): string[] {
  const dir = join(projectRoot, ".aidlc", "stories");
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => join(dir, name))
    .sort();
}

export function gateOptionsFor(projectRoot: string, story: Story, config?: AidlcConfig): GateOptions {
  const policy = loadPolicy(projectRoot);
  const loaded = applyFloors(config ?? loadConfig(projectRoot), policy);
  const pack = {
    evidencePackRequired: evidencePackRequired(policy),
    evidencePackExists: existsSync(evidencePackPath(projectRoot, story.key)),
  };
  if (!story.adrPath) {
    return { config: loaded, adrText: null, ...pack };
  }
  try {
    const full = resolveInside(projectRoot, story.adrPath);
    if (!existsSync(full)) {
      return { config: loaded, adrText: null, ...pack };
    }
    return { config: loaded, adrText: readFileSync(full, "utf8"), ...pack };
  } catch {
    return { config: loaded, adrText: null, adrPathEscapes: true, ...pack };
  }
}

export function formatGate(result: { phase: string; status: string; blockers: string[]; warnings: string[] }): string {
  const lines = [`${result.phase}: ${result.status}`];
  for (const blocker of result.blockers) {
    lines.push(`- ${blocker}`);
  }
  for (const warning of result.warnings) {
    lines.push(`warning: ${warning}`);
  }
  return lines.join("\n");
}
