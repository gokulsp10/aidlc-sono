import type { AidlcConfig, GateResult, Phase, Story, StorySize } from "../types.js";
import { SEVERITIES, SIZES } from "../types.js";

const PUBLISHED_JIRA_KEY = /^[A-Z][A-Z0-9]+-\d+$/;

export interface GateOptions {
  config: AidlcConfig;
  adrText?: string | null;
  adrPathEscapes?: boolean;
  checksPassed?: boolean;
  evidencePackRequired?: boolean;
  evidencePackExists?: boolean;
}

export function isPublishedJiraKey(key: string): boolean {
  return PUBLISHED_JIRA_KEY.test(key) && !/^DRAFT-\d+$/.test(key);
}

export function architectureRequired(story: Story, config: AidlcConfig): boolean {
  if (story.size !== "" && config.guardrails.architectureRequiredFor.includes(story.size)) {
    return true;
  }
  const signals = story.signals;
  return Boolean(
    signals.newApi || signals.newDataStore || signals.securitySensitive || signals.crossService,
  );
}

export function evaluatePhase(story: Story, phase: Phase, options: GateOptions): GateResult {
  const warnings: string[] = [];
  for (const earlier of prerequisites(phase)) {
    const result = evaluateSingle(story, earlier, options);
    warnings.push(...result.warnings);
    if (result.status === "fail") {
      return {
        phase,
        status: "fail",
        blockers: result.blockers.map((blocker) => `${earlier}: ${blocker}`),
        warnings,
      };
    }
  }
  const current = evaluateSingle(story, phase, options);
  return { ...current, warnings: [...warnings, ...current.warnings] };
}

function prerequisites(phase: Phase): Phase[] {
  switch (phase) {
    case "intake":
    case "defects":
      return [];
    case "readiness":
      return ["intake"];
    case "architecture":
      return ["intake", "readiness"];
    case "development":
      return ["intake", "readiness", "architecture"];
    case "qa":
      return ["intake", "readiness", "architecture", "development"];
    case "release":
      return ["intake", "readiness", "architecture", "development", "qa"];
  }
}

function evaluateSingle(story: Story, phase: Phase, options: GateOptions): GateResult {
  const blockers: string[] = [];
  const warnings: string[] = [];
  const rules = options.config.guardrails;

  if (phase === "intake") {
    requireLength(blockers, "Title", story.title, rules.minTitleLength);
    requireLength(blockers, "Problem statement", story.problem, rules.minProblemLength);
    if (story.users.filter((user) => user.trim().length >= 2).length === 0) {
      blockers.push("Name at least one user.");
    }
  }

  if (phase === "readiness") {
    requireLength(blockers, "Description", story.description, rules.minDescriptionLength);
    if (story.acceptanceCriteria.length < rules.minAcceptanceCriteria) {
      blockers.push(`Add at least ${rules.minAcceptanceCriteria} acceptance criteria.`);
    }
    const ids = new Set<string>();
    for (const criterion of story.acceptanceCriteria) {
      if (ids.has(criterion.id)) {
        blockers.push(`Acceptance criterion id ${criterion.id} is duplicated.`);
      }
      ids.add(criterion.id);
      requireLength(
        blockers,
        `Acceptance criterion ${criterion.id}`,
        criterion.statement,
        rules.minTextLength,
      );
    }
    if (!SIZES.includes(story.size as StorySize)) {
      blockers.push("Size must be one of XS, S, M, L, XL.");
    }
    if (story.outOfScope.map((item) => item.trim()).filter(Boolean).length === 0) {
      blockers.push('List out-of-scope items, or use "none".');
    }
    if (story.dependencies.some((item) => item.trim() === "")) {
      blockers.push("Remove empty dependencies.");
    }
    requireLength(blockers, "Verification", story.verification, rules.minTextLength);
    if (story.size === "XL") {
      warnings.push("XL stories are hard to finish in one cycle. Consider splitting this story.");
    }
  }

  if (phase === "architecture") {
    if (!architectureRequired(story, options.config)) {
      return {
        phase,
        status: "waived",
        blockers: [],
        warnings: ["Architecture gate waived for this size and risk signals."],
      };
    }
    if (!story.adrPath) {
      blockers.push("Set adrPath to a decision record inside the project.");
    } else if (options.adrPathEscapes) {
      blockers.push("adrPath must stay inside the project.");
    } else if (options.adrText == null) {
      blockers.push(`ADR not found at ${story.adrPath}.`);
    } else {
      for (const heading of ["Context", "Decision", "Consequences"]) {
        const pattern = new RegExp(`^#{1,3}\\s+${heading}\\s*$`, "im");
        if (!pattern.test(options.adrText)) {
          blockers.push(`ADR is missing a ${heading} heading.`);
        }
      }
    }
  }

  if (phase === "development") {
    if (rules.requireJiraKeyBeforeDevelopment && !isPublishedJiraKey(story.key)) {
      blockers.push("Development requires a Jira key like PROJ-123. Push the draft story first.");
    }
    if (!branchContainsKey(story.evidence.branch ?? "", story.key)) {
      blockers.push(`Set evidence.branch to a branch name that includes ${story.key}.`);
    }
  }

  if (phase === "defects") {
    if (story.defects.length === 0) {
      blockers.push("Add a defect with reproduction, expected result, actual result, and severity.");
    }
    for (const defect of story.defects) {
      if (defect.status === "closed") {
        continue;
      }
      requireLength(blockers, `Defect ${defect.id} title`, defect.title, rules.minTitleLength);
      requireLength(blockers, `Defect ${defect.id} reproduction`, defect.reproduction, rules.minTextLength);
      requireLength(blockers, `Defect ${defect.id} expected`, defect.expected, rules.minTextLength);
      requireLength(blockers, `Defect ${defect.id} actual`, defect.actual, rules.minTextLength);
      if (!SEVERITIES.includes(defect.severity)) {
        blockers.push(`Defect ${defect.id} severity is invalid.`);
      }
    }
  }

  if (phase === "qa" || phase === "release") {
    for (const defect of openBlockingDefects(story, options.config)) {
      blockers.push(`Open ${defect.severity} defect ${defect.id} blocks this gate.`);
    }
  }

  if (phase === "qa") {
    if (story.evidence.testsPassed !== true) {
      blockers.push("Record test evidence with aidlc story evidence --tests-passed true.");
    }
    for (const criterion of story.acceptanceCriteria) {
      requireLength(
        blockers,
        `Acceptance criterion ${criterion.id} evidence`,
        criterion.evidence ?? "",
        rules.minTextLength,
      );
    }
  }

  if (phase === "release") {
    const prUrl = story.evidence.prUrl ?? "";
    if (!/^https?:\/\//.test(prUrl)) {
      blockers.push("Set evidence.prUrl to the pull request URL.");
    }
    const checksPassed = options.checksPassed ?? story.evidence.checksPassed;
    if (checksPassed !== true) {
      blockers.push("GitHub checks have not passed. Run aidlc deploy check --record.");
    }
    if (options.evidencePackRequired && !options.evidencePackExists) {
      blockers.push("Write the release evidence pack with aidlc evidence --story <file>.");
    }
  }

  return {
    phase,
    status: blockers.length === 0 ? "pass" : "fail",
    blockers,
    warnings,
  };
}

function openBlockingDefects(story: Story, config: AidlcConfig) {
  return story.defects.filter(
    (defect) =>
      defect.status === "open" && config.guardrails.blockingSeverities.includes(defect.severity),
  );
}

function requireLength(blockers: string[], label: string, value: string, minimum: number): void {
  if (value.trim().length < minimum) {
    blockers.push(`${label} must be at least ${minimum} characters.`);
  }
}

export function branchContainsKey(branch: string, key: string): boolean {
  if (!branch || !key) {
    return false;
  }
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?:[^0-9]|$)`, "i").test(branch);
}
