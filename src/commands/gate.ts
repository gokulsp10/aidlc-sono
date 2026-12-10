import { flag, hasFlag, type ParsedArgs } from "../args.js";
import { AidlcError } from "../errors.js";
import { appendAudit } from "../enterprise/audit.js";
import { evaluatePhase } from "../lifecycle/gates.js";
import { readStory } from "../lifecycle/story.js";
import { findProjectRoot, formatGate, gateOptionsFor } from "../project.js";
import { PHASES, type Phase } from "../types.js";
import { resolveInside } from "../paths.js";

export function runGate(args: ParsedArgs, cwd: string): number {
  const sub = args.positionals[1];
  if (sub !== "check") {
    throw new AidlcError("Usage: aidlc gate check --story <file> [--phase <phase>]", 2);
  }
  const storyFlag = flag(args, "story");
  if (!storyFlag) {
    throw new AidlcError("gate check requires --story.", 2);
  }
  const root = findProjectRoot(cwd);
  const file = resolveInside(root, storyFlag);
  const story = readStory(file);
  const phaseValue = flag(args, "phase") ?? story.phase;
  if (!PHASES.includes(phaseValue as Phase)) {
    throw new AidlcError(`Unknown phase "${phaseValue}".`, 2);
  }
  const result = evaluatePhase(story, phaseValue as Phase, gateOptionsFor(root, story));
  appendAudit(root, { action: "gate", key: story.key, phase: result.phase, status: result.status });
  if (hasFlag(args, "json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatGate(result));
  }
  return result.status === "fail" ? 1 : 0;
}
