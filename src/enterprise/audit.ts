import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadPolicy } from "./policy.js";

export interface AuditEvent {
  at: string;
  actor: string;
  action: "gate" | "phase" | "deploy" | "evidence" | "enterprise";
  key: string;
  phase: string;
  status: string;
}

export function auditPath(projectRoot: string): string {
  return join(projectRoot, ".aidlc", "audit.jsonl");
}

export function appendAudit(
  projectRoot: string,
  event: Pick<AuditEvent, "action" | "key" | "phase" | "status">,
): void {
  const policy = loadPolicy(projectRoot);
  if (!policy.controls.audit) {
    return;
  }
  const line: AuditEvent = {
    at: new Date().toISOString(),
    actor: process.env.USERNAME || process.env.USER || "unknown",
    action: event.action,
    key: event.key,
    phase: event.phase,
    status: event.status,
  };
  const destination = auditPath(projectRoot);
  mkdirSync(dirname(destination), { recursive: true });
  appendFileSync(destination, `${JSON.stringify(line)}\n`, "utf8");
}

export function readAudit(projectRoot: string): AuditEvent[] {
  const file = auditPath(projectRoot);
  if (!existsSync(file)) {
    return [];
  }
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as AuditEvent);
}
