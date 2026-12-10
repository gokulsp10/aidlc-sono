import { flag, hasFlag, type ParsedArgs } from "../args.js";
import { loadConfig } from "../config.js";
import { appendAudit } from "../enterprise/audit.js";
import { AidlcError } from "../errors.js";
import { createGitHubClient } from "../integrations/github.js";
import { evaluatePhase } from "../lifecycle/gates.js";
import { readStory, writeStory } from "../lifecycle/story.js";
import { resolveInside } from "../paths.js";
import { findProjectRoot, formatGate, gateOptionsFor } from "../project.js";

export async function runDeploy(args: ParsedArgs, cwd: string): Promise<number> {
  const sub = args.positionals[1];
  if (sub !== "check" && sub !== "run") {
    throw new AidlcError("Usage: aidlc deploy <check|run> --story <file>", 2);
  }
  const root = findProjectRoot(cwd);
  const config = loadConfig(root);
  const storyFlag = flag(args, "story");
  if (!storyFlag) {
    throw new AidlcError("deploy requires --story.", 2);
  }
  const file = resolveInside(root, storyFlag);
  const story = readStory(file);
  const ref = flag(args, "ref") ?? story.evidence.branch;
  if (!ref) {
    throw new AidlcError("Set evidence.branch or pass --ref.");
  }
  const client = createGitHubClient({
    cwd: root,
    env: process.env,
    repositoryEnv: config.github.repositoryEnv,
    tokenEnv: config.github.tokenEnv,
    requiredChecks: config.github.requiredChecks,
  });
  const checks = await client.check(ref);
  for (const line of checks.lines) {
    console.log(line);
  }
  if (hasFlag(args, "record")) {
    story.evidence.checksPassed = checks.passed;
    writeStory(file, story);
  }
  if (!checks.passed) {
    return 1;
  }
  if (sub === "check") {
    return 0;
  }

  if (!config.github.deployWorkflow) {
    throw new AidlcError("Set github.deployWorkflow in .aidlc/aidlc.config.json before deploying.");
  }
  const gate = evaluatePhase(story, "release", {
    ...gateOptionsFor(root, story, config),
    checksPassed: true,
  });
  console.log(formatGate(gate));
  if (gate.status === "fail") {
    appendAudit(root, { action: "deploy", key: story.key, phase: "release", status: "refused" });
    return 1;
  }
  await client.dispatch(config.github.deployWorkflow, ref);
  appendAudit(root, { action: "deploy", key: story.key, phase: "release", status: "dispatched" });
  console.log(`Dispatched ${config.github.deployWorkflow} on ${ref}.`);
  return 0;
}
