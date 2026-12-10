import assert from "node:assert/strict";
import test from "node:test";
import { commandCatalog } from "../dist/commands/catalog.js";
import { defaultConfig } from "../dist/config.js";
import { formatWorkList } from "../dist/work/items.js";
import { loadMine } from "../dist/work/mine.js";

const jiraEnv = {
  JIRA_BASE_URL: "https://example.atlassian.net",
  JIRA_EMAIL: "dev@example.com",
  JIRA_API_TOKEN: "secret-token",
};

test("the command list includes the sprint command", () => {
  const catalog = commandCatalog();
  assert.match(catalog, /aidlc work mine/);
  assert.match(catalog, /aidlc commands/);
  assert.equal(catalog.includes("secret-token"), false);
});

test("a sprint question returns Jira items with the highest priority first", async () => {
  const bodies = [];
  const fetchImpl = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : {};
    bodies.push(body.jql);
    if (String(body.jql).includes("openSprints")) {
      return json(200, {
        issues: [
          { key: "PROJ-1", fields: { summary: "Update copy", status: { name: "To Do" }, priority: { name: "Low" } } },
          { key: "PROJ-2", fields: { summary: "Payment timeout", status: { name: "In Progress" }, priority: { name: "Highest" } } },
        ],
      });
    }
    return json(404, {});
  };
  const loaded = await loadMine(defaultConfig(), jiraEnv, process.cwd(), fetchImpl);
  assert.equal(loaded.heading, "Current sprint, highest priority first");
  assert.deepEqual(loaded.items.map((item) => item.key), ["PROJ-2", "PROJ-1"]);
  const text = formatWorkList(loaded.heading, loaded.items);
  assert.match(text, /1\. Highest  PROJ-2  In Progress  Payment timeout/);
  assert.match(text, /2\. Low  PROJ-1/);
  assert.equal(bodies.some((jql) => String(jql).includes("secret-token")), false);
});

test("Jira without a sprint falls back to open items", async () => {
  const fetchImpl = async (_url, init = {}) => {
    const jql = JSON.parse(init.body).jql;
    if (String(jql).includes("openSprints")) {
      return json(400, { errorMessages: ["The sprint field is not available"] });
    }
    return json(200, {
      issues: [
        { key: "PROJ-4", fields: { summary: "Later", status: { name: "To Do" }, priority: { name: "Medium" } } },
        { key: "PROJ-3", fields: { summary: "Now", status: { name: "To Do" }, priority: { name: "High" } } },
      ],
    });
  };
  const loaded = await loadMine(defaultConfig(), jiraEnv, process.cwd(), fetchImpl);
  assert.match(loaded.heading, /Open items/);
  assert.deepEqual(loaded.items.map((item) => item.key), ["PROJ-3", "PROJ-4"]);
});

test("GitHub issues assigned to the user sort by priority label", async () => {
  const config = defaultConfig();
  config.workTracking.system = "github";
  const fetchImpl = async (url) => {
    if (String(url).endsWith("/user")) {
      return json(200, { login: "dev" });
    }
    return json(200, [
      { number: 10, title: "Nice to have", state: "open", labels: [{ name: "priority: low" }], pull_request: undefined },
      { number: 8, title: "Checkout down", state: "open", labels: [{ name: "priority: highest" }] },
      { number: 9, title: "A pull request", state: "open", labels: [{ name: "priority: highest" }], pull_request: { url: "x" } },
    ]);
  };
  const loaded = await loadMine(
    config,
    { GITHUB_REPOSITORY: "acme/app", GITHUB_TOKEN: "gh-secret" },
    process.cwd(),
    fetchImpl,
  );
  assert.match(loaded.heading, /Open issues assigned to you/);
  assert.deepEqual(
    loaded.items.map((item) => item.key),
    ["#8", "#10"],
  );
});

function json(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return typeof body === "string" ? body : JSON.stringify(body);
    },
  };
}
