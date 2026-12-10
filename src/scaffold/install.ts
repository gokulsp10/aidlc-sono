import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { defaultConfig } from "../config.js";
import { defaultEnterprisePolicy } from "../enterprise/policy.js";
import { packageVersion, templatesRoot } from "../paths.js";
import { insertManagedMarker, mergeAgentsBlock } from "./markers.js";

export interface InstallReport {
  written: string[];
  updated: string[];
  kept: string[];
}

export interface InstallOptions {
  target: string;
  workflow?: boolean;
  dryRun?: boolean;
  templates?: string;
  version?: string;
}

export function installProject(options: InstallOptions): InstallReport {
  const report: InstallReport = { written: [], updated: [], kept: [] };
  const templates = options.templates ?? templatesRoot();
  const version = options.version ?? packageVersion();
  const dryRun = options.dryRun ?? false;

  copyTree(join(templates, "github"), join(options.target, ".github"), options.target, version, dryRun, report);
  copyTree(join(templates, "aidlc"), join(options.target, ".aidlc"), options.target, version, dryRun, report);
  writeCreateOnly(
    join(options.target, ".aidlc", "aidlc.config.json"),
    `${JSON.stringify(defaultConfig(), null, 2)}\n`,
    options.target,
    dryRun,
    report,
  );
  writeCreateOnly(
    join(options.target, ".aidlc", "enterprise.json"),
    `${JSON.stringify(defaultEnterprisePolicy(), null, 2)}\n`,
    options.target,
    dryRun,
    report,
  );
  writeCreateOnly(
    join(options.target, ".aidlc", "stories", ".gitkeep"),
    "",
    options.target,
    dryRun,
    report,
  );
  writeCreateOnly(
    join(options.target, ".vscode", "extensions.json"),
    `${JSON.stringify({ recommendations: ["GitHub.copilot", "GitHub.copilot-chat"] }, null, 2)}\n`,
    options.target,
    dryRun,
    report,
  );
  mergeGitignore(options.target, dryRun, report);
  mergeAgents(options.target, templates, dryRun, report);

  if (options.workflow) {
    writeCreateOnly(
      join(options.target, ".github", "workflows", "aidlc-gate.yml"),
      readFileSync(join(templates, "examples", "aidlc-gate.yml"), "utf8"),
      options.target,
      dryRun,
      report,
    );
  }

  return report;
}

function copyTree(
  sourceRoot: string,
  targetRoot: string,
  projectRoot: string,
  version: string,
  dryRun: boolean,
  report: InstallReport,
): void {
  if (!existsSync(sourceRoot)) {
    return;
  }
  for (const source of walk(sourceRoot)) {
    const destination = join(targetRoot, relative(sourceRoot, source));
    const raw = readFileSync(source, "utf8");
    const extension = extname(source);
    const contents = extension === ".md" ? insertManagedMarker(raw, version) : raw;
    placeFile(destination, contents, projectRoot, dryRun, report, extension === ".md" ? "markdown" : "json");
  }
}

function placeFile(
  destination: string,
  contents: string,
  projectRoot: string,
  dryRun: boolean,
  report: InstallReport,
  kind: "markdown" | "json",
): void {
  const relativePath = relative(projectRoot, destination);
  const existing = existsSync(destination) ? readFileSync(destination, "utf8") : null;
  if (existing === contents || (existing !== null && !ownedByAidlc(existing, kind))) {
    report.kept.push(relativePath);
    return;
  }
  const action = existing === null ? report.written : report.updated;
  action.push(relativePath);
  if (!dryRun) {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, contents, "utf8");
  }
}

function ownedByAidlc(existing: string, kind: "markdown" | "json"): boolean {
  if (kind === "markdown") {
    return existing.includes("<!-- aidlc:managed");
  }
  return existing.includes('"aidlcManaged": true');
}

function writeCreateOnly(
  destination: string,
  contents: string,
  projectRoot: string,
  dryRun: boolean,
  report: InstallReport,
): void {
  const relativePath = relative(projectRoot, destination);
  if (existsSync(destination)) {
    report.kept.push(relativePath);
    return;
  }
  report.written.push(relativePath);
  if (!dryRun) {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, contents, "utf8");
  }
}

function mergeGitignore(projectRoot: string, dryRun: boolean, report: InstallReport): void {
  const destination = join(projectRoot, ".gitignore");
  const line = ".aidlc/local/";
  const existing = existsSync(destination) ? readFileSync(destination, "utf8") : "";
  if (existing.split(/\r?\n/).includes(line)) {
    report.kept.push(".gitignore");
    return;
  }
  const next = existing.length === 0 ? `${line}\n` : `${existing.replace(/\s*$/, "")}\n${line}\n`;
  (existing.length === 0 ? report.written : report.updated).push(".gitignore");
  if (!dryRun) {
    writeFileSync(destination, next, "utf8");
  }
}

function mergeAgents(projectRoot: string, templates: string, dryRun: boolean, report: InstallReport): void {
  const destination = join(projectRoot, "AGENTS.md");
  const body = readFileSync(join(templates, "AGENTS.block.md"), "utf8");
  const existing = existsSync(destination) ? readFileSync(destination, "utf8") : null;
  const next = mergeAgentsBlock(existing, body);
  if (existing === next) {
    report.kept.push("AGENTS.md");
    return;
  }
  (existing === null ? report.written : report.updated).push("AGENTS.md");
  if (!dryRun) {
    writeFileSync(destination, next, "utf8");
  }
}

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}
