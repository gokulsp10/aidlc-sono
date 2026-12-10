import { flag, type ParsedArgs } from "../args.js";
import { AidlcError } from "../errors.js";
import { loadPolicy, savePolicy } from "../enterprise/policy.js";
import { appendAudit } from "../enterprise/audit.js";
import { findProjectRoot } from "../project.js";

export function runEnterprise(args: ParsedArgs, cwd: string): number {
  const sub = args.positionals[1] ?? "show";
  const root = findProjectRoot(cwd);
  if (sub === "show") {
    console.log(JSON.stringify(loadPolicy(root), null, 2));
    return 0;
  }
  if (sub !== "set") {
    throw new AidlcError("Usage: aidlc enterprise show | aidlc enterprise set --client <name> [--program <name>] [--owner <name>]", 2);
  }
  const client = flag(args, "client");
  const program = flag(args, "program");
  const owner = flag(args, "owner");
  if (!client && !program && !owner) {
    throw new AidlcError("enterprise set needs --client, --program, or --owner.", 2);
  }
  const policy = loadPolicy(root);
  if (client) {
    policy.engagement.client = client;
  }
  if (program) {
    policy.engagement.program = program;
  }
  if (owner) {
    policy.engagement.owner = owner;
  }
  savePolicy(root, policy);
  appendAudit(root, {
    action: "enterprise",
    key: "",
    phase: "",
    status: policy.engagement.client || "updated",
  });
  console.log(`Engagement client: ${policy.engagement.client || "not set"}`);
  console.log(`Program: ${policy.engagement.program || "not set"}`);
  console.log(`Owner: ${policy.engagement.owner || "not set"}`);
  return 0;
}
