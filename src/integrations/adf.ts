export interface AdfDoc {
  type: "doc";
  version: 1;
  content: AdfNode[];
}

interface AdfNode {
  type: string;
  text?: string;
  content?: AdfNode[];
  attrs?: Record<string, unknown>;
}

export function markdownToAdf(markdown: string): AdfDoc {
  const content: AdfNode[] = [];
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  let bullets: string[] = [];

  const flushParagraph = (): void => {
    if (paragraph.length === 0) {
      return;
    }
    content.push(textBlock("paragraph", paragraph.join(" ")));
    paragraph = [];
  };

  const flushBullets = (): void => {
    if (bullets.length === 0) {
      return;
    }
    content.push({
      type: "bulletList",
      content: bullets.map((bullet) => ({
        type: "listItem",
        content: [textBlock("paragraph", bullet)],
      })),
    });
    bullets = [];
  };

  for (const line of lines) {
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushBullets();
      content.push({
        type: "heading",
        attrs: { level: heading[1].length },
        content: [{ type: "text", text: heading[2] }],
      });
      continue;
    }
    if (bullet) {
      flushParagraph();
      bullets.push(bullet[1]);
      continue;
    }
    if (line.trim() === "") {
      flushParagraph();
      flushBullets();
      continue;
    }
    flushBullets();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushBullets();

  if (content.length === 0) {
    content.push(textBlock("paragraph", ""));
  }
  return { type: "doc", version: 1, content };
}

export function adfToText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || typeof value !== "object") {
    return "";
  }
  return render(value as AdfNode).trim();
}

export function extractAcceptanceCriteria(text: string): { id: string; statement: string }[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => /^#{1,6}\s+acceptance criteria\s*$/i.test(line));
  if (start === -1) {
    return [];
  }
  const criteria: { id: string; statement: string }[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,6}\s+/.test(line)) {
      break;
    }
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (bullet && bullet[1].trim()) {
      criteria.push({ id: `AC-${criteria.length + 1}`, statement: bullet[1].trim() });
    }
  }
  return criteria;
}

function textBlock(type: string, text: string): AdfNode {
  return {
    type,
    content: [{ type: "text", text }],
  };
}

function render(node: AdfNode): string {
  if (node.type === "text") {
    return node.text ?? "";
  }
  if (node.type === "heading") {
    const level = typeof node.attrs?.level === "number" ? node.attrs.level : 1;
    return `${"#".repeat(level)} ${renderChildren(node).trim()}\n`;
  }
  if (node.type === "paragraph") {
    return `${renderChildren(node).trim()}\n`;
  }
  if (node.type === "bulletList") {
    return (node.content ?? []).map((item) => `- ${render(item).trim()}`).join("\n") + "\n";
  }
  if (node.type === "listItem" || node.type === "doc") {
    return renderChildren(node);
  }
  return renderChildren(node);
}

function renderChildren(node: AdfNode): string {
  return (node.content ?? []).map((child) => render(child)).join("");
}
