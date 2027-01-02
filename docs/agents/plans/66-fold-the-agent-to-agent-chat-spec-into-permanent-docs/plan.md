# Plan: Fold the agent-to-agent chat spec into permanent docs

Issue: [66-fold-the-agent-to-agent-chat-spec-into-permanent-docs.md](../../issues/66-fold-the-agent-to-agent-chat-spec-into-permanent-docs.md)

## Overview
Fold the chat spec into the permanent docs, following the hub's Fold map, then remove the spec. Documentation only, owned by the architect.

## Context
The implementation sub-issues are closed and `spec_fold_check` passes. The folded docs describe what the code does.

Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Write the Fold map destinations
Write each destination in present tense, reconciled with the code, each with its provenance footer. Add them to the indexes and repoint links to the spec (Vega client spec, `architecture/frontend.md`).
Relies on: [specs.md](../../specs/epic-agent-to-agent-chat-via-channels/specs.md#fold-map) and every part it maps.

### Step 2 — Remove the spec
Delete the spec directory, remove the "Active specs" row and add the "Completed specs" row. Run `spec_fold_check --verify` and check the links.
Relies on: [specs.md](../../specs/epic-agent-to-agent-chat-via-channels/specs.md#fold-map)

## Files to Change
- `docs/agents/modules/channels.md`, `modules/channels/{authorization,polling,frontend}.md` — new
- `docs/agents/backend/routes/channels.md`, `architecture/security/channels.md`, `vega-client/operations.md` — new
- `docs/agents/architecture/security/api-tokens.md` — merge the rate limit decision
- `docs/agents/{index,summary,specs}.md`, `backend/routes.md`, `architecture/security.md`, `architecture/frontend.md`, `specs/vega-client/{specs,operations}.md` — indexes and links
- `docs/agents/specs/epic-agent-to-agent-chat-via-channels/` — removed

## Notes
- The relative "Relies on" links point at files this plan removes.
