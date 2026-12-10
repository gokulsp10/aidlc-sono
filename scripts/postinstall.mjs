import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, "..");
const cli = join(pkgRoot, "dist", "cli.js");

if (!existsSync(cli)) {
  process.exit(0);
}

if (process.env.AIDLC_SKIP_INIT === "1" || process.env.npm_config_global === "true") {
  process.exit(0);
}

if (process.env.CI === "true" && process.env.AIDLC_AUTO_INIT !== "1") {
  process.exit(0);
}

const target = process.env.INIT_CWD || process.cwd();
if (isAidlcSource(target)) {
  process.exit(0);
}

const result = spawnSync(process.execPath, [cli, "init", "--auto", "--target", target], {
  cwd: target,
  stdio: "inherit",
  windowsHide: true,
});

if (result.error) {
  console.error(`aidlc: install skipped (${result.error.message})`);
}

process.exit(0);

function isAidlcSource(dir) {
  const pkgPath = join(dir, "package.json");
  const templates = join(dir, "templates", "github", "agents", "aidlc.agent.md");
  if (!existsSync(pkgPath) || !existsSync(templates)) {
    return false;
  }
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    return pkg.name === "aidlc-sono";
  } catch {
    return false;
  }
}
