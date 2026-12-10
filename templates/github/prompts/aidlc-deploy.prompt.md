---
name: AIDLC deploy
description: Run the release gate and dispatch the deploy workflow
argument-hint: Story file
agent: AIDLC Release
---

Run the release gate for the story in this message. Dispatch the configured workflow only if the gate passes and this message asks to deploy.
