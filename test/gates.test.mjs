import assert from "node:assert/strict";
import test from "node:test";
import { defaultConfig } from "../dist/config.js";
import { evaluatePhase } from "../dist/lifecycle/gates.js";
import { blankStory } from "../dist/lifecycle/story.js";
import { assertCanEnter } from "../dist/lifecycle/transition.js";

const problem = "Operators cannot tell which service owns a failed customer request.";
const description = "Record the owning service on each failed request and show it in the log.";

function readyStory() {
  const story = blankStory("DRAFT-1", "Trace failed requests");
  story.problem = problem;
  story.users = ["on-call engineer"];
  story.description = description;
  story.acceptanceCriteria = [
    { id: "AC-1", statement: "A failed request log includes the owning service." },
    { id: "AC-2", statement: "A request without an owner is rejected in review." },
  ];
  story.size = "S";
  story.outOfScope = ["none"];
  story.verification = "Run the request log test and read the owner field.";
  return story;
}

function options(storyOverrides = {}) {
  const config = defaultConfig();
  Object.assign(config.guardrails, storyOverrides);
  return { config, adrText: null };
}

test("intake fails until the problem and a user are present", () => {
  const story = blankStory("DRAFT-1", "Short");
  const missing = evaluatePhase(story, "intake", options());
  assert.equal(missing.status, "fail");
  story.title = "Trace failed requests";
  story.problem = problem;
  story.users = ["on-call engineer"];
  assert.equal(evaluatePhase(story, "intake", options()).status, "pass");
});

test("readiness requires criteria, size, scope, and verification", () => {
  const story = readyStory();
  story.acceptanceCriteria = [];
  assert.equal(evaluatePhase(story, "readiness", options()).status, "fail");
  story.acceptanceCriteria = readyStory().acceptanceCriteria;
  assert.equal(evaluatePhase(story, "readiness", options()).status, "pass");
});

test("architecture is waived for a small story and required for a risky one", () => {
  const small = readyStory();
  assert.equal(evaluatePhase(small, "architecture", options()).status, "waived");

  const risky = readyStory();
  risky.signals = { securitySensitive: true };
  const missing = evaluatePhase(risky, "architecture", options());
  assert.equal(missing.status, "fail");
  assert.ok(missing.blockers.some((line) => line.includes("adrPath")));

  const adr = "# Choice\n\n## Context\n\nNeed a boundary.\n\n## Decision\n\nKeep it in the log.\n\n## Consequences\n\nCallers send the owner.\n";
  const passed = evaluatePhase(risky, "architecture", { ...options(), adrText: adr });
  risky.adrPath = "docs/adr/0001-owner.md";
  assert.equal(evaluatePhase(risky, "architecture", { ...options(), adrText: adr }).status, "pass");
  assert.equal(passed.status, "fail");
});

test("development rejects a draft key and a branch for a different story", () => {
  const story = readyStory();
  story.evidence.branch = "feature/PROJ-10-other";
  const draft = evaluatePhase(story, "development", options());
  assert.equal(draft.status, "fail");
  assert.ok(draft.blockers.some((line) => line.includes("Jira key")));

  story.key = "PROJ-1";
  story.evidence.branch = "feature/PROJ-10-other";
  assert.equal(evaluatePhase(story, "development", options()).status, "fail");

  story.evidence.branch = "feature/PROJ-1-owner";
  assert.equal(evaluatePhase(story, "development", options()).status, "pass");
});

test("qa and release block on missing evidence and open critical defects", () => {
  const story = readyStory();
  story.key = "PROJ-1";
  story.evidence.branch = "feature/PROJ-1-owner";
  assert.equal(evaluatePhase(story, "qa", options()).status, "fail");

  story.evidence.testsPassed = true;
  for (const criterion of story.acceptanceCriteria) {
    criterion.evidence = "Observed the owning service in the failed-request log.";
  }
  assert.equal(evaluatePhase(story, "qa", options()).status, "pass");

  story.defects.push({
    id: "DEF-1",
    title: "Owner missing",
    severity: "critical",
    status: "open",
    reproduction: "Send a request with no owner and open the log.",
    expected: "The log names the owning service.",
    actual: "The owner field is empty.",
  });
  assert.equal(evaluatePhase(story, "qa", options()).status, "fail");

  story.defects[0].status = "fixed";
  story.evidence.prUrl = "https://github.com/org/repo/pull/10";
  story.evidence.checksPassed = true;
  assert.equal(evaluatePhase(story, "release", options()).status, "pass");
});

test("a forward phase change is refused when its gate fails", () => {
  const story = readyStory();
  const gate = assertCanEnter(story, "development", options());
  assert.equal(gate.status, "fail");
  const back = assertCanEnter({ ...story, phase: "qa" }, "development", options());
  assert.equal(back.status, "pass");
});
