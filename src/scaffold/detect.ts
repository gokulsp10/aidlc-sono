import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const SKIP_DIRECTORIES = new Set([
  "node_modules",
  "dist",
  "build",
  "bin",
  "obj",
  "coverage",
  ".git",
  ".aidlc",
  ".github",
  ".vscode",
  ".vs",
]);

const SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".cs",
  ".java",
  ".go",
  ".rs",
  ".rb",
  ".php",
  ".cpp",
  ".cc",
  ".c",
  ".h",
  ".vue",
  ".kt",
  ".swift",
  ".sql",
]);

const MANIFEST_NAMES = new Set([
  "package.json",
  "go.mod",
  "requirements.txt",
  "pyproject.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "Cargo.toml",
  "composer.json",
  "*.csproj",
  "*.sln",
]);

export interface ProjectScan {
  kind: "existing" | "new";
  name: string;
  languages: { extension: string; count: number }[];
  manifests: string[];
  topLevel: string[];
  scripts: string[];
  sourceFiles: number;
}

export function detectProject(root: string): ProjectScan {
  const counts = new Map<string, number>();
  const manifests: string[] = [];
  let sourceFiles = 0;
  walk(root, root, counts, manifests, (extension) => {
    sourceFiles += 1;
    counts.set(extension, (counts.get(extension) ?? 0) + 1);
  });

  const packageJson = readPackage(root);
  const hasCode = sourceFiles > 0;
  const hasProjectManifest = manifests.some((file) => file !== "package.json");
  const hasDependencies = packageJson.dependencyCount > 0;
  const kind = hasCode || hasProjectManifest || hasDependencies ? "existing" : "new";

  return {
    kind,
    name: packageJson.name || folderName(root),
    languages: [...counts.entries()]
      .map(([extension, count]) => ({ extension, count }))
      .sort((left, right) => right.count - left.count || left.extension.localeCompare(right.extension)),
    manifests: manifests.sort(),
    topLevel: topLevel(root),
    scripts: packageJson.scripts,
    sourceFiles,
  };
}

export function githubRepositoryFromGit(root: string): string {
  const result = spawnSync("git", ["remote", "get-url", "origin"], {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.status !== 0) {
    return "";
  }
  const remote = result.stdout.trim();
  const match = /github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?$/i.exec(remote);
  return match ? `${match[1]}/${match[2]}` : "";
}

function walk(
  root: string,
  dir: string,
  counts: Map<string, number>,
  manifests: string[],
  onSource: (extension: string) => void,
): void {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".github") {
      continue;
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) {
        continue;
      }
      const depth = relative(root, full).split(/[\\/]/).length;
      if (depth > 4 || counts.size > 40) {
        continue;
      }
      walk(root, full, counts, manifests, onSource);
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    const lower = entry.name.toLowerCase();
    if (
      MANIFEST_NAMES.has(lower) ||
      lower.endsWith(".csproj") ||
      lower.endsWith(".sln")
    ) {
      manifests.push(relative(root, full));
    }
    const dot = lower.lastIndexOf(".");
    const extension = dot >= 0 ? lower.slice(dot) : "";
    if (SOURCE_EXTENSIONS.has(extension)) {
      onSource(extension);
    }
  }
}

function topLevel(root: string): string[] {
  try {
    return readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && !SKIP_DIRECTORIES.has(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

function readPackage(root: string): { name: string; scripts: string[]; dependencyCount: number } {
  const file = join(root, "package.json");
  if (!existsSync(file)) {
    return { name: "", scripts: [], dependencyCount: 0 };
  }
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as {
      name?: string;
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    return {
      name: parsed.name ?? "",
      scripts: Object.keys(parsed.scripts ?? {}).sort(),
      dependencyCount:
        Object.keys(parsed.dependencies ?? {}).length + Object.keys(parsed.devDependencies ?? {}).length,
    };
  } catch {
    return { name: "", scripts: [], dependencyCount: 0 };
  }
}

function folderName(root: string): string {
  const trimmed = root.replace(/[\\/]+$/, "");
  const parts = trimmed.split(/[\\/]/);
  return parts[parts.length - 1] || "project";
}

export function directoryExists(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
