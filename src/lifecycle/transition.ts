import type { GateOptions } from "./gates.js";
import { evaluatePhase } from "./gates.js";
import type { GateResult, Phase, Story } from "../types.js";

const FORWARD: Phase[] = [
  "intake",
  "readiness",
  "architecture",
  "development",
  "qa",
  "release",
];

export function assertCanEnter(story: Story, target: Phase, options: GateOptions): GateResult {
  if (target === "defects") {
    return evaluatePhase(story, "defects", options);
  }
  if (target === story.phase) {
    return evaluatePhase(story, target, options);
  }
  if (isBackward(story.phase, target)) {
    return {
      phase: target,
      status: "pass",
      blockers: [],
      warnings: ["Moved backward. Re-run the gate before leaving this phase."],
    };
  }
  return evaluatePhase(story, target, options);
}

function isBackward(from: Phase, to: Phase): boolean {
  if (from === "defects") {
    return to === "intake" || to === "readiness" || to === "architecture" || to === "development";
  }
  return FORWARD.indexOf(to) < FORWARD.indexOf(from);
}
