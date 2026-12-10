import { relative } from "node:path";
import { loadConfig } from "../config.js";
import { evaluatePhase } from "../lifecycle/gates.js";
import { readStory } from "../lifecycle/story.js";
import { findProjectRoot, formatGate, gateOptionsFor, listStoryFiles } from "../project.js";

export function runStatus(cwd: string, json: boolean): number {
  const root = findProjectRoot(cwd);
  const config = loadConfig(root);
  const stories = listStoryFiles(root).map((file) => {
    const story = readStory(file);
    const gate = evaluatePhase(story, story.phase, gateOptionsFor(root, story, config));
    return {
      file: relative(root, file),
      key: story.key,
      title: story.title,
      phase: story.phase,
      gate,
    };
  });

  if (json) {
    console.log(JSON.stringify({ stories }, null, 2));
    return 0;
  }
  if (stories.length === 0) {
    console.log("No stories yet. Select the AIDLC agent and start intake, or run aidlc story new.");
    return 0;
  }
  for (const story of stories) {
    console.log(`${story.key}  ${story.title}  phase=${story.phase}  ${story.file}`);
    console.log(formatGate(story.gate));
  }
  return 0;
}
