import assert from "node:assert/strict";
import test from "node:test";
import { defaultConfig } from "../dist/config.js";
import { adfToText, extractAcceptanceCriteria, markdownToAdf } from "../dist/integrations/adf.js";
import { judgeChecks } from "../dist/integrations/github.js";
import { applyJiraIssue, createJiraClient } from "../dist/integrations/jira.js";
import { blankStory } from "../dist/lifecycle/story.js";
import { createGitHubClient } from "../dist/integrations/github.js";

test("ADF keeps headings and acceptance criteria", () => {
  const markdown = "## Acceptance criteria\n\n- The log names the owning service.\n- Empty owners fail review.\n";
  const text = adfToText(markdownToAdf(markdown));
  assert.match(text, /Acceptance criteria/);
  assert.match(text, /owning service/);
  const criteria = extractAcceptanceCriteria(text);
  assert.equal(criteria.length, 2);
  assert.equal(criteria[0].id, "AC-1");
});

test("Jira client creates, reads, and transitions an issue", async () => {
  const calls = [];
  const description = markdownToAdf("## Acceptance criteria\n\n- The log names the owning service.\n");
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body });
    if (init.method === "POST" && String(url).endsWith("/rest/api/3/issue")) {
      return json(201, { key: "PROJ-9" });
    }
    if (String(url).endsWith("/transitions") && (init.method ?? "GET") === "GET") {
      return json(200, { transitions: [{ id: "21", name: "In Progress" }] });
    }
    if (String(url).endsWith("/transitions") && init.method === "POST") {
      return json(204, "");
    }
    if (String(url).includes("/issue/PROJ-9")) {
      return json(200, {
        key: "PROJ-9",
        fields: {
          summary: "Trace failed requests",
          status: { name: "To Do" },
          description,
        },
      });
    }
    return json(404, { error: "missing" });
  };

  const client = createJiraClient({
    baseUrl: "https://example.atlassian.net",
    email: "dev@example.com",
    token: "secret-token",
    fetchImpl,
  });
  const created = await client.createIssue({
    projectKey: "PROJ",
    issueType: "Story",
    summary: "Trace failed requests",
    description: "Find the owner.",
  });
  assert.equal(created.key, "PROJ-9");
  assert.equal(calls.some((call) => String(call.body ?? "").includes("secret-token")), false);

  const issue = await client.getIssue("PROJ-9");
  const story = applyJiraIssue(blankStory("DRAFT-1", "old"), issue, defaultConfig());
  assert.equal(story.key, "PROJ-9");
  assert.equal(story.phase, "readiness");
  assert.equal(story.acceptanceCriteria.length, 1);

  await client.transition("PROJ-9", "In Progress");
  const post = calls.find((call) => call.method === "POST" && call.url.endsWith("/transitions"));
  assert.match(post.body, /"id":"21"/);
});

test("GitHub checks fail closed when runs are missing or red", async () => {
  assert.equal(judgeChecks([], []).passed, false);
  assert.equal(
    judgeChecks([{ name: "test", status: "completed", conclusion: "success" }], []).passed,
    true,
  );
  assert.equal(
    judgeChecks([{ name: "test", status: "completed", conclusion: "failure" }], ["test"]).passed,
    false,
  );

  const fetchImpl = async () =>
    json(200, {
      check_runs: [{ name: "build", status: "completed", conclusion: "success" }],
    });
  const client = createGitHubClient({
    cwd: process.cwd(),
    env: { GITHUB_REPOSITORY: "org/repo", GITHUB_TOKEN: "token" },
    repositoryEnv: "GITHUB_REPOSITORY",
    tokenEnv: "GITHUB_TOKEN",
    requiredChecks: ["build"],
    fetchImpl,
    useGh: false,
  });
  const result = await client.check("feature/PROJ-1");
  assert.equal(result.passed, true);
});

function json(status, body) {
  const text = body === "" ? "" : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
  };
}
