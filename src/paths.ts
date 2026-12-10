import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AidlcError } from "./errors.js";

export function packageRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  while (true) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: string };
      if (pkg.name === "aidlc-sono") {
        return dir;
      }
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new AidlcError("Could not find the aidlc package root.");
    }
    dir = parent;
  }
}

export function packageVersion(): string {
  const pkg = JSON.parse(readFileSync(join(packageRoot(), "package.json"), "utf8")) as {
    version: string;
  };
  return pkg.version;
}

export function templatesRoot(): string {
  return join(packageRoot(), "templates");
}

export function resolveInside(root: string, target: string): string {
  const full = resolve(root, target);
  const rel = relative(root, full);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new AidlcError(`Path must stay inside the project: ${target}`);
  }
  return full;
}
