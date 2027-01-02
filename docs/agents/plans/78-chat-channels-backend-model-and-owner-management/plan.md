# Plan: Chat channels: backend model and owner management

Issue: [78-chat-channels-backend-model-and-owner-management.md](../../issues/78-chat-channels-backend-model-and-owner-management.md)

## Overview
Add the `channel` backend module: the channel and message entities with their migration, the
field rules, and the create, list, show and rename routes on the personal path (show also accepts a
`channel` token). Record the "no rate limit" decision in the API token security page.

Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

See [backend.md](backend.md) for the full plan.
