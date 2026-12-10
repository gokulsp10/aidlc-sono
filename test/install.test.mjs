import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { installProject } from "../dist/scaffold/install.js";
import { validateCustomization } from "../dist/scaffold/validate.js";

const cli = join(import.meta.dirname, "..", "dist", "cli.js");

test("templates match the VS Code agent and skill contract", () => {
  const result = validateCustomization(join(import.meta.dirname, "..", "templates"), "template");
  assert.deepEqual(result.errors, []);
});

test("init is idempotent and does not overwrite config or unmarked files", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-"));
  try {
    const first = installProject({ target: dir, version: "0.1.0" });
    assert.ok(first.written.some((file) => file.replaceAll("\\", "/").endsWith(".github/agents/aidlc.agent.md")));
    const configPath = join(dir, ".aidlc", "aidlc.config.json");
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    config.jira.projectKey = "TEST";
    writeFileSync(configPath, JSON.stringify(config));

    const agentPath = join(dir, ".github", "agents", "aidlc-qa.agent.md");
    const agent = readFileSync(agentPath, "utf8");
    assert.match(agent, /^---\n/);
    assert.match(agent, /<!-- aidlc:managed version=0\.1\.0 -->/);
    writeFileSync(agentPath, agent.replace("<!-- aidlc:managed version=0.1.0 -->", "LOCAL EDIT"));

    const second = installProject({ target: dir, version: "0.1.0" });
    assert.equal(JSON.parse(readFileSync(configPath, "utf8")).jira.projectKey, "TEST");
    assert.match(readFileSync(agentPath, "utf8"), /LOCAL EDIT/);
    assert.ok(second.kept.some((file) => file.replaceAll("\\", "/").endsWith("aidlc-qa.agent.md")));

    const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
    assert.equal(agents.split("<!-- aidlc:start -->").length, 2);
    installProject({ target: dir, version: "0.1.0" });
    assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8").split("<!-- aidlc:start -->").length, 2);

    const installed = validateCustomization(dir, "project");
    assert.deepEqual(installed.errors, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the story CLI enforces phase order", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-story-"));
  try {
    assert.equal(run(["init", "--target", dir], dir).status, 0);
    const created = run(["story", "new", "--title", "Trace failed requests"], dir);
    assert.equal(created.status, 0);
    const story = created.stdout.trim();

    assert.equal(run(["gate", "check", "--story", story, "--phase", "intake"], dir).status, 1);
    assert.equal(
      run(
        [
          "story",
          "set",
          "--story",
          story,
          "--problem",
          "Operators cannot tell which service owns a failed customer request.",
          "--user",
          "on-call engineer",
        ],
        dir,
      ).status,
      0,
    );
    assert.equal(run(["gate", "check", "--story", story, "--phase", "intake", "--json"], dir).status, 0);

    const blocked = run(["story", "set", "--story", story, "--phase", "development"], dir);
    assert.equal(blocked.status, 1);
    assert.match(JSON.parse(readFileSync(story, "utf8")).phase, /intake/);

    assert.equal(
      run(
        [
          "story",
          "set",
          "--story",
          story,
          "--description",
          "Record the owning service on each failed request and show it in the log.",
          "--size",
          "S",
          "--verification",
          "Run the request log test and read the owner field.",
          "--criterion",
          "A failed request log includes the owning service.",
          "--criterion",
          "A request without an owner is rejected in review.",
          "--out-of-scope",
          "none",
          "--phase",
          "readiness",
        ],
        dir,
      ).status,
      0,
    );

    const draftMove = run(["story", "set", "--story", story, "--phase", "development"], dir);
    assert.equal(draftMove.status, 1);

    const moved = run(["story", "set", "--story", story, "--key", "PROJ-1"], dir);
    assert.equal(moved.status, 0);
    const published = join(dir, ".aidlc", "stories", "PROJ-1.json");
    assert.equal(
      run(
        ["story", "evidence", "--story", published, "--branch", "feature/PROJ-1-owner"],
        dir,
      ).status,
      0,
    );
    assert.equal(run(["story", "set", "--story", published, "--phase", "development"], dir).status, 0);
    assert.equal(run(["gate", "check", "--story", published, "--phase", "qa"], dir).status, 1);

    run(
      [
        "story",
        "ac",
        "--story",
        published,
        "--id",
        "AC-1",
        "--evidence",
        "Observed the owning service in the failed-request log.",
      ],
      dir,
    );
    run(
      [
        "story",
        "ac",
        "--story",
        published,
        "--id",
        "AC-2",
        "--evidence",
        "Review rejected a change that left the owner empty.",
      ],
      dir,
    );
    run(["story", "evidence", "--story", published, "--tests-passed", "true"], dir);
    assert.equal(run(["story", "set", "--story", published, "--phase", "qa"], dir).status, 0);

    const defect = run(
      [
        "story",
        "defect",
        "--story",
        published,
        "--title",
        "Owner missing",
        "--severity",
        "critical",
        "--reproduction",
        "Send a request with no owner and open the log.",
        "--expected",
        "The log names the owning service.",
        "--actual",
        "The owner field is empty.",
      ],
      dir,
    );
    assert.equal(defect.status, 0);
    assert.equal(JSON.parse(readFileSync(published, "utf8")).phase, "defects");
    assert.equal(run(["gate", "check", "--story", published, "--phase", "release"], dir).status, 1);
    assert.equal(
      run(["story", "resolve", "--story", published, "--id", "DEF-1", "--status", "fixed"], dir).status,
      0,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("skill commands are real CLI commands", () => {
  const help = run(["--help"], process.cwd()).stdout;
  const skills = join(import.meta.dirname, "..", "templates", "github", "skills");
  const text = walk(skills)
    .filter((file) => file.endsWith("SKILL.md"))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  const found = new Set(text.match(/aidlc (?:story [a-z]+|gate check|deploy [a-z]+|init)/g) ?? []);
  assert.ok(found.size > 0);
  for (const command of found) {
    assert.ok(help.includes(command), `help is missing ${command}`);
  }
});

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function run(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
  });
}
