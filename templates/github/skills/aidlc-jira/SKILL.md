---
name: aidlc-jira
description: "Pulls a Jira issue into a local story and pushes story text back to Jira. Use when creating, updating, or transitioning a Jira issue."
---

# Jira

Set `jira.projectKey` in `.aidlc/aidlc.config.json`. Provide the environment variables named there (`JIRA_BASE_URL`, `JIRA_EMAIL`, and `JIRA_API_TOKEN` by default). Do not write the token into a file.

Pull an existing issue:

```
npx aidlc story pull --key PROJ-123
```

Pull keeps local evidence, defects, and the ADR path. It refreshes the summary, description, and Jira status.

Push a draft. The command replaces the draft key with the key Jira returns:

```
npx aidlc story push --story .aidlc/stories/DRAFT-1.json
```

Push an existing key to update the summary and description:

```
npx aidlc story push --story .aidlc/stories/PROJ-123.json
```

Transition in Jira without moving the local phase:

```
npx aidlc story transition --story .aidlc/stories/PROJ-123.json --name "In Progress"
```

The local phase still changes only through `npx aidlc story set --phase`.

List the signed-in user's current sprint, highest priority first:

```
npx aidlc work mine
```
