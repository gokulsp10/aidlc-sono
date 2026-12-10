export { parseArgs } from "./args.js";
export { defaultConfig, loadConfig, mergeConfig } from "./config.js";
export { AidlcError } from "./errors.js";
export { adfToText, extractAcceptanceCriteria, markdownToAdf } from "./integrations/adf.js";
export { applyJiraIssue, createJiraClient, jiraCredentials, storyDescription } from "./integrations/jira.js";
export { createGitHubClient, judgeChecks } from "./integrations/github.js";
export { architectureRequired, branchContainsKey, evaluatePhase, isPublishedJiraKey } from "./lifecycle/gates.js";
export { blankStory, normalizeStory, readStory, writeStory } from "./lifecycle/story.js";
export { assertCanEnter } from "./lifecycle/transition.js";
export { installProject } from "./scaffold/install.js";
export { insertManagedMarker, mergeAgentsBlock } from "./scaffold/markers.js";
export { validateCustomization } from "./scaffold/validate.js";
export type {
  AidlcConfig,
  Defect,
  GateResult,
  Phase,
  Story,
  StorySize,
} from "./types.js";
