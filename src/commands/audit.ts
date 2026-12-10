import { hasFlag, type ParsedArgs } from "../args.js";
import { readAudit } from "../enterprise/audit.js";
import { findProjectRoot } from "../project.js";

export function runAudit(args: ParsedArgs, cwd: string): number {
  const events = readAudit(findProjectRoot(cwd));
  if (hasFlag(args, "json")) {
    console.log(JSON.stringify({ events }, null, 2));
    return 0;
  }
  if (events.length === 0) {
    console.log("No audit events yet.");
    return 0;
  }
  for (const event of events) {
    console.log(`${event.at}  ${event.action}  ${event.key || "-"}  ${event.phase || "-"}  ${event.status}  ${event.actor}`);
  }
  return 0;
}
