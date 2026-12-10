import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { defaultConfig } from "../dist/config.js";
import { applyFloors, defaultEnterprisePolicy } from "../dist/enterprise/policy.js";
import { evaluatePhase } from "../dist/lifecycle/gates.js";
import { blankStory } from "../dist/lifecycle/story.js";

const cli = join(import.meta.dirname, "..", "dist", "cli.js");
const problem = "Operators cannot tell which service owns a failed customer request.";
const description = "Record the owning service on each failed request and show it in the log.";

test("floors raise a weaker project threshold", () => {
  const config = defaultConfig();
  config.guardrails.minAcceptanceCriteria = 1;
  config.guardrails.blockingSeverities = ["blocker"];
  const policy = defaultEnterprisePolicy();
  policy.floors.minAcceptanceCriteria = 3;
  policy.floors.blockingSeverities = ["critical"];
  const effective = applyFloors(config, policy);
  assert.equal(effective.guardrails.minAcceptanceCriteria, 3);
  assert.deepEqual(effective.guardrails.blockingSeverities, ["blocker", "critical"]);

  const story = blankStory("PROJ-1", "Trace failed requests");
  story.problem = problem;
  story.users = ["on-call engineer"];
  story.description = description;
  story.acceptanceCriteria = [
    { id: "AC-1", statement: "A failed request log includes the owning service." },
    { id: "AC-2", statement: "A request without an owner is rejected in review." },
  ];
  story.size = "S";
  story.outOfScope = ["Paging."];
  story.verification = "Run the request log test and read the owner field.";
  const result = evaluatePhase(story, "readiness", { config: effective });
  assert.equal(result.status, "fail");
  assert.ok(result.blockers.some((line) => line.includes("3")));
});

test("a named client cannot release without an evidence pack", () => {
  const story = releaseReady();
  const missing = evaluatePhase(story, "release", {
    config: defaultConfig(),
    evidencePackRequired: true,
    evidencePackExists: false,
  });
  assert.equal(missing.status, "fail");
  assert.ok(missing.blockers.some((line) => line.includes("evidence pack")));

  const packed = evaluatePhase(story, "release", {
    config: defaultConfig(),
    evidencePackRequired: true,
    evidencePackExists: true,
  });
  assert.equal(packed.status, "pass");
});

test("enterprise setup writes a pack and an audit line without storing a token", () => {
  const dir = mkdtempSync(join(tmpdir(), "aidlc-enterprise-"));
  try {
    const installed = run(["init", "--target", dir, "--non-interactive"], dir);
    assert.equal(installed.status, 0, installed.stderr);
    const named = run(
      ["enterprise", "set", "--client", "Northwind", "--program", "Cards", "--owner", "Sonata Delivery"],
      dir,
    );
    assert.equal(named.status, 0, named.stderr);
    const policy = JSON.parse(readFileSync(join(dir, ".aidlc", "enterprise.json"), "utf8"));
    assert.equal(policy.engagement.client, "Northwind");
    assert.equal(policy.publisher, "Sonata Software");
    assert.equal(policy.product, "aidlc-sono");

    const storyFile = join(dir, ".aidlc", "stories", "PROJ-1.json");
    writeFileSync(storyFile, `${JSON.stringify(releaseReady(), null, 2)}\n`);
    const packed = run(["evidence", "--story", ".aidlc/stories/PROJ-1.json"], dir);
    assert.equal(packed.status, 0, packed.stderr);
    const pack = readFileSync(join(dir, "docs", "releases", "PROJ-1.md"), "utf8");
    assert.match(pack, /Northwind/);
    assert.match(pack, /PROJ-1/);
    assert.equal(pack.includes("super-secret-token"), false);

    const gate = run(["gate", "check", "--story", ".aidlc/stories/PROJ-1.json", "--phase", "release"], dir);
    assert.equal(gate.status, 0, gate.stderr);
    const audit = readFileSync(join(dir, ".aidlc", "audit.jsonl"), "utf8");
    assert.match(audit, /"action":"evidence"/);
    assert.match(audit, /"action":"gate"/);
    assert.equal(audit.includes("super-secret-token"), false);
    const config = readFileSync(join(dir, ".aidlc", "aidlc.config.json"), "utf8");
    assert.equal(config.includes("Northwind"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function releaseReady() {
  const story = blankStory("PROJ-1", "Trace failed requests");
  story.problem = problem;
  story.users = ["on-call engineer"];
  story.description = description;
  story.acceptanceCriteria = [
    {
      id: "AC-1",
      statement: "A failed request log includes the owning service.",
      evidence: "The log line showed the owner field.",
    },
    {
      id: "AC-2",
      statement: "A request without an owner is rejected in review.",
      evidence: "Review rejected the empty owner.",
    },
  ];
  story.size = "S";
  story.outOfScope = ["Paging."];
  story.verification = "Run the request log test and read the owner field.";
  story.evidence = {
    branch: "feature/PROJ-1-owner",
    testsPassed: true,
    checksPassed: true,
    prUrl: "https://github.com/acme/app/pull/10",
  };
  return story;
}

function run(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, GIT_CEILING_DIRECTORIES: cwd },
  });
}
