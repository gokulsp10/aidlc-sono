import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { flag, type ParsedArgs } from "../args.js";
import { AidlcError } from "../errors.js";
import { appendAudit } from "../enterprise/audit.js";
import { evidenceMarkdown, evidencePackPath } from "../enterprise/evidence.js";
import { loadPolicy } from "../enterprise/policy.js";
import { evaluatePhase } from "../lifecycle/gates.js";
import { readStory } from "../lifecycle/story.js";
import { resolveInside } from "../paths.js";
import { findProjectRoot, gateOptionsFor } from "../project.js";
import { PHASES } from "../types.js";

export function runEvidence(args: ParsedArgs, cwd: string): number {
  const storyFlag = flag(args, "story");
  if (!storyFlag) {
    throw new AidlcError("evidence requires --story.", 2);
  }
  const root = findProjectRoot(cwd);
  const story = readStory(resolveInside(root, storyFlag));
  const policy = loadPolicy(root);
  const options = gateOptionsFor(root, story);
  const gates = PHASES.filter((phase) => phase !== "defects").map((phase) =>
    evaluatePhase(story, phase, options),
  );
  const destination = evidencePackPath(root, story.key);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, evidenceMarkdown(story, policy, gates), "utf8");
  appendAudit(root, { action: "evidence", key: story.key, phase: story.phase, status: "written" });
  console.log(relative(root, destination));
  return 0;
}
