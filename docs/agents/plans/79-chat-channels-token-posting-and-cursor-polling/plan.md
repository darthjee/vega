# Plan: Chat channels: token posting and cursor polling

Issue: [79-chat-channels-token-posting-and-cursor-polling.md](../../issues/79-chat-channels-token-posting-and-cursor-polling.md)

## Overview
Add the message post and read routes to the backend `channel` module, with sequence allocation and
strict read query validation.

Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

See [backend.md](backend.md) for the full plan.
