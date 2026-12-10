import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { flag, flagAll, parseBoolean, type ParsedArgs } from "../args.js";
import { loadConfig } from "../config.js";
import { appendAudit } from "../enterprise/audit.js";
import { AidlcError } from "../errors.js";
import { applyJiraIssue, createJiraClient, jiraCredentials, storyDescription } from "../integrations/jira.js";
import { isPublishedJiraKey } from "../lifecycle/gates.js";
import { assertCanEnter } from "../lifecycle/transition.js";
import { blankStory, isSignalName, nextId, readStory, writeStory } from "../lifecycle/story.js";
import { resolveInside } from "../paths.js";
import { findProjectRoot, formatGate, gateOptionsFor } from "../project.js";
import { PHASES, SEVERITIES, SIZES, type Phase, type Severity, type Story, type StorySize } from "../types.js";

export async function runStory(args: ParsedArgs, cwd: string): Promise<number> {
  const sub = args.positionals[1];
  const root = findProjectRoot(cwd);
  switch (sub) {
    case "new":
      return storyNew(args, root);
    case "set":
      return storySet(args, root);
    case "evidence":
      return storyEvidence(args, root);
    case "ac":
      return storyAc(args, root);
    case "defect":
      return storyDefect(args, root);
    case "resolve":
      return storyResolve(args, root);
    case "pull":
      return storyPull(args, root);
    case "push":
      return storyPush(args, root);
    case "transition":
      return storyTransition(args, root);
    default:
      throw new AidlcError(
        "Usage: aidlc story <new|set|evidence|ac|defect|resolve|pull|push|transition>",
        2,
      );
  }
}

function storyNew(args: ParsedArgs, root: string): number {
  const title = required(args, "title");
  const typeValue = flag(args, "type") ?? "story";
  if (typeValue !== "story" && typeValue !== "bug" && typeValue !== "task") {
    throw new AidlcError("--type must be story, bug, or task.", 2);
  }
  const dir = join(root, ".aidlc", "stories");
  mkdirSync(dir, { recursive: true });
  const existing = readdirSync(dir).filter((name) => /^DRAFT-\d+\.json$/.test(name));
  const key = nextId(
    existing.map((name) => name.replace(/\.json$/, "")),
    "DRAFT",
  );
  const file = join(dir, `${key}.json`);
  writeStory(file, blankStory(key, title, typeValue));
  console.log(file);
  return 0;
}

function storySet(args: ParsedArgs, root: string): number {
  const file = storyPath(args, root);
  const story = readStory(file);
  const next: Story = structuredClone(story);
  assign(args, "title", (value) => {
    next.title = value;
  });
  assign(args, "problem", (value) => {
    next.problem = value;
  });
  assign(args, "description", (value) => {
    next.description = value;
  });
  assign(args, "verification", (value) => {
    next.verification = value;
  });
  assign(args, "adr", (value) => {
    next.adrPath = value;
  });
  assign(args, "key", (value) => {
    next.key = value;
  });
  const size = flag(args, "size");
  if (size !== undefined) {
    if (!SIZES.includes(size as StorySize)) {
      throw new AidlcError("--size must be XS, S, M, L, or XL.", 2);
    }
    next.size = size as StorySize;
  }
  next.users.push(...flagAll(args, "user"));
  next.dependencies.push(...flagAll(args, "dependency"));
  next.outOfScope.push(...flagAll(args, "out-of-scope"));
  for (const statement of flagAll(args, "criterion")) {
    next.acceptanceCriteria.push({
      id: nextId(next.acceptanceCriteria.map((item) => item.id), "AC"),
      statement,
    });
  }
  for (const signal of flagAll(args, "signal")) {
    const match = /^([A-Za-z0-9]+)=(true|false)$/.exec(signal);
    if (!match || !isSignalName(match[1])) {
      throw new AidlcError(
        "--signal must look like newApi=true. Names: newApi, newDataStore, securitySensitive, crossService.",
        2,
      );
    }
    next.signals[match[1]] = match[2] === "true";
  }

  const phase = flag(args, "phase");
  if (phase !== undefined) {
    if (!PHASES.includes(phase as Phase)) {
      throw new AidlcError(`Unknown phase "${phase}".`, 2);
    }
    const gate = assertCanEnter(next, phase as Phase, gateOptionsFor(root, next));
    if (gate.status === "fail") {
      console.log(formatGate(gate));
      return 1;
    }
    next.phase = phase as Phase;
    appendAudit(root, { action: "phase", key: next.key, phase: next.phase, status: gate.status });
    for (const warning of gate.warnings) {
      console.log(`warning: ${warning}`);
    }
  }

  saveMoved(root, file, next);
  console.log(`${next.key} updated`);
  return 0;
}

function storyEvidence(args: ParsedArgs, root: string): number {
  const file = storyPath(args, root);
  const story = readStory(file);
  assign(args, "branch", (value) => {
    story.evidence.branch = value;
  });
  assign(args, "pr-url", (value) => {
    story.evidence.prUrl = value;
  });
  assign(args, "verification-notes", (value) => {
    story.evidence.verificationNotes = value;
  });
  const tests = flag(args, "tests-passed");
  if (tests !== undefined) {
    story.evidence.testsPassed = parseBoolean(tests, "--tests-passed");
  }
  const checks = flag(args, "checks-passed");
  if (checks !== undefined) {
    story.evidence.checksPassed = parseBoolean(checks, "--checks-passed");
  }
  writeStory(file, story);
  console.log(`${story.key} evidence updated`);
  return 0;
}

function storyAc(args: ParsedArgs, root: string): number {
  const file = storyPath(args, root);
  const story = readStory(file);
  const id = required(args, "id");
  const evidence = required(args, "evidence");
  const criterion = story.acceptanceCriteria.find((item) => item.id === id);
  if (!criterion) {
    throw new AidlcError(`Acceptance criterion ${id} was not found.`);
  }
  criterion.evidence = evidence;
  writeStory(file, story);
  console.log(`${story.key} ${id} evidence recorded`);
  return 0;
}

function storyDefect(args: ParsedArgs, root: string): number {
  const file = storyPath(args, root);
  const story = readStory(file);
  const severity = required(args, "severity");
  if (!SEVERITIES.includes(severity as Severity)) {
    throw new AidlcError("--severity must be blocker, critical, major, or minor.", 2);
  }
  story.defects.push({
    id: nextId(story.defects.map((item) => item.id), "DEF"),
    title: required(args, "title"),
    severity: severity as Severity,
    status: "open",
    reproduction: required(args, "reproduction"),
    expected: required(args, "expected"),
    actual: required(args, "actual"),
  });
  const gate = assertCanEnter(story, "defects", gateOptionsFor(root, story));
  if (gate.status === "fail") {
    console.log(formatGate(gate));
    return 1;
  }
  story.phase = "defects";
  writeStory(file, story);
  appendAudit(root, { action: "phase", key: story.key, phase: "defects", status: gate.status });
  console.log(`${story.key} defect ${story.defects[story.defects.length - 1].id} filed`);
  return 0;
}

function storyResolve(args: ParsedArgs, root: string): number {
  const file = storyPath(args, root);
  const story = readStory(file);
  const id = required(args, "id");
  const status = required(args, "status");
  if (status !== "open" && status !== "fixed" && status !== "closed") {
    throw new AidlcError("--status must be open, fixed, or closed.", 2);
  }
  const defect = story.defects.find((item) => item.id === id);
  if (!defect) {
    throw new AidlcError(`Defect ${id} was not found.`);
  }
  defect.status = status;
  writeStory(file, story);
  console.log(`${story.key} ${id} ${status}`);
  return 0;
}

async function storyPull(args: ParsedArgs, root: string): Promise<number> {
  const key = required(args, "key");
  const config = loadConfig(root);
  const client = createJiraClient(jiraCredentials(config, process.env));
  const issue = await client.getIssue(key);
  const destination = join(root, ".aidlc", "stories", `${issue.key}.json`);
  const explicit = flag(args, "story");
  const source = explicit ? resolveInside(root, explicit) : destination;
  const base = existsSync(source) ? readStory(source) : blankStory(issue.key, issue.summary);
  const next = applyJiraIssue(base, issue, config);
  mkdirSync(dirname(destination), { recursive: true });
  writeStory(destination, next);
  console.log(destination);
  return 0;
}

async function storyPush(args: ParsedArgs, root: string): Promise<number> {
  const file = storyPath(args, root);
  const story = readStory(file);
  const config = loadConfig(root);
  if (!config.jira.projectKey) {
    throw new AidlcError("Set jira.projectKey in .aidlc/aidlc.config.json before pushing.");
  }
  const client = createJiraClient(jiraCredentials(config, process.env));
  const description = storyDescription(story);
  if (/^DRAFT-\d+$/.test(story.key)) {
    const created = await client.createIssue({
      projectKey: config.jira.projectKey,
      issueType: config.jira.issueType,
      summary: story.title,
      description,
    });
    story.key = created.key;
    saveMoved(root, file, story);
    console.log(created.key);
    return 0;
  }
  await client.updateIssue(story.key, { summary: story.title, description });
  console.log(`${story.key} pushed`);
  return 0;
}

async function storyTransition(args: ParsedArgs, root: string): Promise<number> {
  const file = storyPath(args, root);
  const story = readStory(file);
  const name = required(args, "name");
  if (!isPublishedJiraKey(story.key)) {
    throw new AidlcError("Push the story to Jira before transitioning it.");
  }
  const config = loadConfig(root);
  const client = createJiraClient(jiraCredentials(config, process.env));
  await client.transition(story.key, name);
  story.jiraStatus = name;
  writeStory(file, story);
  console.log(`${story.key} transitioned to ${name}`);
  return 0;
}

function saveMoved(root: string, file: string, story: Story): void {
  const destination = join(root, ".aidlc", "stories", `${story.key}.json`);
  if (resolve(file) !== resolve(destination) && existsSync(destination)) {
    throw new AidlcError(`Story file already exists for ${story.key}.`);
  }
  mkdirSync(dirname(destination), { recursive: true });
  writeStory(destination, story);
  if (resolve(file) !== resolve(destination)) {
    rmSync(file, { force: true });
  }
}

function storyPath(args: ParsedArgs, root: string): string {
  const value = required(args, "story");
  return resolveInside(root, value);
}

function required(args: ParsedArgs, name: string): string {
  const value = flag(args, name);
  if (!value) {
    throw new AidlcError(`--${name} is required.`, 2);
  }
  return value;
}

function assign(args: ParsedArgs, name: string, apply: (value: string) => void): void {
  const value = flag(args, name);
  if (value !== undefined) {
    apply(value);
  }
}


