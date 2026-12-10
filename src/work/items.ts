export interface WorkItem {
  key: string;
  title: string;
  status: string;
  priority: string;
  rank: number;
}

const RANKS: Record<string, number> = {
  highest: 0,
  critical: 0,
  blocker: 0,
  urgent: 0,
  p0: 0,
  high: 1,
  p1: 1,
  medium: 2,
  normal: 2,
  p2: 2,
  low: 3,
  p3: 3,
  lowest: 4,
  trivial: 4,
  p4: 4,
};

export function priorityRank(label: string): number {
  const value = label.trim().toLowerCase().replace(/^priority[:\s-]*/, "");
  return RANKS[value] ?? 9;
}

export function bestPriority(labels: string[]): { priority: string; rank: number } {
  let selected = { priority: "", rank: 9 };
  for (const label of labels) {
    const rank = priorityRank(label);
    if (rank < selected.rank) {
      selected = { priority: label, rank };
    }
  }
  return selected;
}

export function sortWorkItems(items: WorkItem[]): WorkItem[] {
  return [...items].sort((left, right) => left.rank - right.rank || left.key.localeCompare(right.key));
}

export function formatWorkList(heading: string, items: WorkItem[]): string {
  if (items.length === 0) {
    return `${heading}\n\nNo items.`;
  }
  const lines = [`${heading} (${items.length})`, ""];
  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.priority || "unset"}  ${item.key}  ${item.status}  ${item.title}`);
  });
  return lines.join("\n");
}
