export function commandCatalog(): string {
  return `AIDLC commands

In Copilot chat, type / to open this list. A sentence also works. "What are the items in the current sprint for me?" runs aidlc work mine.

Sprint and status
  aidlc commands           This list
  aidlc work mine          Your current sprint, highest priority first
  aidlc status             Local stories and the gate for each one
  aidlc doctor             Setup, engagement, and missing environment names

Stories
  aidlc story new --title "<text>"
  aidlc story set --story <file> --phase <phase>
  aidlc story pull --key PROJ-123
  aidlc story push --story <file>
  aidlc gate check --story <file>
  aidlc evidence --story <file>
  aidlc deploy check --story <file> --record
  aidlc deploy run --story <file>

Engagement
  aidlc enterprise show
  aidlc enterprise set --client "<name>" --program "<name>" --owner "<name>"
  aidlc audit

Phases: intake, readiness, architecture, development, qa, defects, release.
`;
}

export function runCommands(): number {
  console.log(commandCatalog());
  return 0;
}
