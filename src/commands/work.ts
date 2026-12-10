import type { ParsedArgs } from "../args.js";
import { loadConfig } from "../config.js";
import { AidlcError } from "../errors.js";
import { findProjectRoot } from "../project.js";
import { formatWorkList } from "../work/items.js";
import { loadMine } from "../work/mine.js";

export async function runWork(args: ParsedArgs, cwd: string): Promise<number> {
  const sub = args.positionals[1];
  if (sub !== "mine") {
    throw new AidlcError("Usage: aidlc work mine", 2);
  }
  const root = findProjectRoot(cwd);
  const loaded = await loadMine(loadConfig(root), process.env, root);
  console.log(formatWorkList(loaded.heading, loaded.items));
  return 0;
}
