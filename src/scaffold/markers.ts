export const MANAGED_MARKER = "<!-- aidlc:managed";
export const AGENTS_START = "<!-- aidlc:start -->";
export const AGENTS_END = "<!-- aidlc:end -->";

export function insertManagedMarker(content: string, version: string): string {
  const marker = `${MANAGED_MARKER} version=${version} -->`;
  const normalized = content.replace(/^\uFEFF/, "");
  if (normalized.startsWith("---\n") || normalized.startsWith("---\r\n")) {
    const end = normalized.indexOf("\n---", 3);
    if (end !== -1) {
      const after = end + 4;
      return `${normalized.slice(0, after)}\n${marker}${normalized.slice(after)}`;
    }
  }
  return `${marker}\n${normalized}`;
}

export function mergeAgentsBlock(existing: string | null, body: string): string {
  const block = `${AGENTS_START}\n${body.trim()}\n${AGENTS_END}\n`;
  if (!existing) {
    return block;
  }
  const start = existing.indexOf(AGENTS_START);
  const end = existing.indexOf(AGENTS_END);
  if (start !== -1 && end !== -1 && end > start) {
    return `${existing.slice(0, start)}${block}${existing.slice(end + AGENTS_END.length).replace(/^\n/, "")}`;
  }
  if (start !== -1 || end !== -1) {
    throw new Error("AGENTS.md has an unbalanced aidlc marker. Repair the markers before updating.");
  }
  const separator = existing.endsWith("\n") ? "\n" : "\n\n";
  return `${existing}${separator}${block}`;
}
