# Plan: Create the agent-to-agent chat spec hub

Issue: [63-create-the-agent-to-agent-chat-spec-hub.md](../../issues/63-create-the-agent-to-agent-chat-spec-hub.md)

## Overview
Write the pipeline spec of #11 (hub and parts) and index it in `docs/agents/specs.md`.
Documentation only.

## Context
The issue declares a spec hub that it creates itself. The spec consumes the shipped API-token
contract (#5) and the Vega client spec (#9, `docs/agents/specs/vega-client/`).

## Implementation Steps

### Step 1 — Write the hub and parts
Create `docs/agents/specs/epic-agent-to-agent-chat-via-channels/` with `specs.md` (pipeline
fields, Goal, Scope, Decisions, Parts, Fold map, Required tests, Reference) and `model.md`,
`authorization.md`, `api.md`, `polling.md`, `ui.md`, `client.md`, `security.md`, `testing.md`,
each ending with Required tests and Reference.

### Step 2 — Index the hub
Add the row with status `Drafting` to `docs/agents/specs.md`.

## Files to Change
- `docs/agents/specs/epic-agent-to-agent-chat-via-channels/*.md` — new spec
- `docs/agents/specs.md` — Active specs row

## Notes
- Planned while the declared spec does not exist yet: this is a `Spec Generation` issue whose hub
  has no git history (the generation exemption of the spec pipeline), and the owner answered
  "Create the hub as part of this issue".
- "Token-only channel access" and "the owner sees the live feed" pull apart. The spec decides that
  the owner's session may read, never post, and flags it for #64.
