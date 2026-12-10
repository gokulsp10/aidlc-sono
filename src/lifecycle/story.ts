import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { AidlcError } from "../errors.js";
import {
  PHASES,
  SEVERITIES,
  SIGNAL_NAMES,
  SIZES,
  type AcceptanceCriterion,
  type Defect,
  type Phase,
  type Severity,
  type SignalName,
  type Story,
  type StoryEvidence,
  type StorySignals,
  type StorySize,
} from "../types.js";

export function blankStory(key: string, title: string, type: Story["type"] = "story"): Story {
  return {
    key,
    title,
    phase: "intake",
    type,
    problem: "",
    users: [],
    description: "",
    acceptanceCriteria: [],
    size: "",
    dependencies: [],
    outOfScope: [],
    verification: "",
    signals: {},
    evidence: {},
    defects: [],
  };
}

export function readStory(file: string): Story {
  if (!existsSync(file)) {
    throw new AidlcError(`Story file not found: ${file}`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new AidlcError(`Could not parse story file ${file}.`);
  }
  return normalizeStory(raw);
}

export function writeStory(file: string, story: Story): void {
  writeFileSync(file, `${JSON.stringify(story, null, 2)}\n`, "utf8");
}

export function normalizeStory(input: unknown): Story {
  const value = asObject(input, "Story");
  const phase = asString(value.phase, "phase");
  if (!PHASES.includes(phase as Phase)) {
    throw new AidlcError(`Story phase "${phase}" is not a lifecycle phase.`);
  }
  const type = asString(value.type, "type", "story");
  if (type !== "story" && type !== "bug" && type !== "task") {
    throw new AidlcError(`Story type "${type}" is invalid.`);
  }
  const size = asString(value.size, "size", "");
  if (size !== "" && !SIZES.includes(size as StorySize)) {
    throw new AidlcError(`Story size "${size}" is invalid.`);
  }

  return {
    key: asString(value.key, "key"),
    title: asString(value.title, "title"),
    phase: phase as Phase,
    type,
    problem: asString(value.problem, "problem"),
    users: asStringArray(value.users, "users"),
    description: asString(value.description, "description"),
    acceptanceCriteria: asCriteria(value.acceptanceCriteria),
    size: size as StorySize | "",
    dependencies: asStringArray(value.dependencies, "dependencies"),
    outOfScope: asStringArray(value.outOfScope, "outOfScope"),
    verification: asString(value.verification, "verification"),
    signals: asSignals(value.signals),
    adrPath: optionalString(value.adrPath, "adrPath"),
    jiraStatus: optionalString(value.jiraStatus, "jiraStatus"),
    evidence: asEvidence(value.evidence),
    defects: asDefects(value.defects),
  };
}

export function nextId(existing: string[], prefix: string): string {
  let max = 0;
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  for (const id of existing) {
    const match = pattern.exec(id);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }
  return `${prefix}-${max + 1}`;
}

function asCriteria(value: unknown): AcceptanceCriterion[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new AidlcError("acceptanceCriteria must be an array.");
  }
  return value.map((item, index) => {
    const criterion = asObject(item, `acceptanceCriteria[${index}]`);
    return {
      id: asString(criterion.id, `acceptanceCriteria[${index}].id`),
      statement: asString(criterion.statement, `acceptanceCriteria[${index}].statement`),
      evidence: optionalString(criterion.evidence, `acceptanceCriteria[${index}].evidence`),
    };
  });
}

function asDefects(value: unknown): Defect[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new AidlcError("defects must be an array.");
  }
  return value.map((item, index) => {
    const defect = asObject(item, `defects[${index}]`);
    const severity = asString(defect.severity, `defects[${index}].severity`);
    if (!SEVERITIES.includes(severity as Severity)) {
      throw new AidlcError(`Defect severity "${severity}" is invalid.`);
    }
    const status = asString(defect.status, `defects[${index}].status`, "open");
    if (status !== "open" && status !== "fixed" && status !== "closed") {
      throw new AidlcError(`Defect status "${status}" is invalid.`);
    }
    return {
      id: asString(defect.id, `defects[${index}].id`),
      title: asString(defect.title, `defects[${index}].title`),
      severity: severity as Severity,
      status,
      reproduction: asString(defect.reproduction, `defects[${index}].reproduction`),
      expected: asString(defect.expected, `defects[${index}].expected`),
      actual: asString(defect.actual, `defects[${index}].actual`),
    };
  });
}

function asEvidence(value: unknown): StoryEvidence {
  if (value === undefined) {
    return {};
  }
  const evidence = asObject(value, "evidence");
  return {
    branch: optionalString(evidence.branch, "evidence.branch"),
    testsPassed: optionalBoolean(evidence.testsPassed, "evidence.testsPassed"),
    checksPassed: optionalBoolean(evidence.checksPassed, "evidence.checksPassed"),
    prUrl: optionalString(evidence.prUrl, "evidence.prUrl"),
    verificationNotes: optionalString(evidence.verificationNotes, "evidence.verificationNotes"),
  };
}

function asSignals(value: unknown): StorySignals {
  if (value === undefined) {
    return {};
  }
  const signals = asObject(value, "signals");
  const result: StorySignals = {};
  for (const name of SIGNAL_NAMES) {
    const flag = optionalBoolean(signals[name], `signals.${name}`);
    if (flag !== undefined) {
      result[name] = flag;
    }
  }
  return result;
}

function asObject(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new AidlcError(`${label} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, label: string, fallback?: string): string {
  if (value === undefined && fallback !== undefined) {
    return fallback;
  }
  if (typeof value !== "string") {
    throw new AidlcError(`${label} must be a string.`);
  }
  return value;
}

function optionalString(value: unknown, label: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return asString(value, label);
}

function optionalBoolean(value: unknown, label: string): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "boolean") {
    throw new AidlcError(`${label} must be true or false.`);
  }
  return value;
}

function asStringArray(value: unknown, label: string): string[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new AidlcError(`${label} must be an array of strings.`);
  }
  return value;
}

export function isSignalName(value: string): value is SignalName {
  return SIGNAL_NAMES.includes(value as SignalName);
}
