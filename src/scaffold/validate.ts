import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Validation {
  errors: string[];
  warnings: string[];
}

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateCustomization(root: string, layout: "template" | "project"): Validation {
  const result: Validation = { errors: [], warnings: [] };
  const github = layout === "template" ? join(root, "github") : join(root, ".github");
  checkAgents(join(github, "agents"), result);
  checkSkills(join(github, "skills"), result);
  checkPrompts(join(github, "prompts"), result);
  const instructions = join(github, "instructions", "aidlc.instructions.md");
  if (!existsSync(instructions)) {
    result.errors.push("Missing AIDLC instructions file.");
  }
  return result;
}

export function readFrontmatter(text: string): Map<string, string> {
  if (!text.startsWith("---\n")) {
    throw new Error("missing frontmatter");
  }
  const end = text.indexOf("\n---", 3);
  if (end === -1) {
    throw new Error("unterminated frontmatter");
  }
  const map = new Map<string, string>();
  for (const line of text.slice(4, end).split("\n")) {
    const match = /^([A-Za-z0-9-]+):\s*(.*)$/.exec(line);
    if (!match) {
      continue;
    }
    map.set(match[1], match[2].trim().replace(/^["']|["']$/g, ""));
  }
  return map;
}

function checkAgents(dir: string, result: Validation): void {
  if (!existsSync(dir)) {
    result.errors.push("Missing agents directory.");
    return;
  }
  const files = readdirSync(dir).filter((name) => name.endsWith(".agent.md"));
  if (!files.some((name) => name === "aidlc.agent.md")) {
    result.errors.push("Missing the AIDLC orchestrator agent.");
  }
  for (const name of files) {
    requireIdentity(join(dir, name), result);
  }
}

function checkSkills(dir: string, result: Validation): void {
  if (!existsSync(dir)) {
    result.errors.push("Missing skills directory.");
    return;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const file = join(dir, entry.name, "SKILL.md");
    if (!existsSync(file)) {
      result.errors.push(`Skill ${entry.name} is missing SKILL.md.`);
      continue;
    }
    const meta = safeFrontmatter(file, result);
    if (!meta) {
      continue;
    }
    const skillName = meta.get("name");
    if (!skillName || !SKILL_NAME.test(skillName)) {
      result.errors.push(`Skill ${entry.name} has an invalid name.`);
    } else if (skillName !== entry.name) {
      result.errors.push(`Skill folder ${entry.name} does not match name ${skillName}.`);
    }
    const description = meta.get("description") ?? "";
    if (description.length === 0 || description.length > 1024) {
      result.errors.push(`Skill ${entry.name} needs a description of 1 to 1024 characters.`);
    }
  }
}

function checkPrompts(dir: string, result: Validation): void {
  if (!existsSync(dir)) {
    result.errors.push("Missing prompts directory.");
    return;
  }
  for (const name of readdirSync(dir).filter((file) => file.endsWith(".prompt.md"))) {
    const meta = safeFrontmatter(join(dir, name), result);
    if (meta && !meta.get("description")) {
      result.errors.push(`Prompt ${name} is missing a description.`);
    }
  }
}

function requireIdentity(file: string, result: Validation): void {
  const meta = safeFrontmatter(file, result);
  if (!meta) {
    return;
  }
  if (!meta.get("name") || !meta.get("description")) {
    result.errors.push(`${file} needs a name and a description.`);
  }
}

function safeFrontmatter(file: string, result: Validation): Map<string, string> | null {
  try {
    return readFrontmatter(readFileSync(file, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : "invalid file";
    result.errors.push(`${file}: ${message}`);
    return null;
  }
}
