# Plan: Vega client: define channel operations and ready the spec

Issue: [69-vega-client-define-channel-operations-and-ready-the-spec.md](../../issues/69-vega-client-define-channel-operations-and-ready-the-spec.md)

## Overview

Documentation only. Make the channel operations of the Vega client final, as a mapping onto the
chat spec's contract, remove the statements that spec made stale and set the spec to `Ready`.

## Context

The chat spec (`docs/agents/specs/epic-agent-to-agent-chat-via-channels/`) is `Ready` and owns the
channel API contract. The client spec links to it and restates only the client's behavior. This is
the last enhancement of the Vega client spec.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:f8c7f9f339ee9fbc39c66ae9ed8d909e40e55baac69aebfd58bfb3619cea4c13`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Final channel operations
Rewrite `Availability` and `Channel operations` in `operations.md` with the final commands,
requests, success body checks, argument validation, pagination, errors and untrusted content, and
add the matching required tests.
Relies on: [operations.md](../../specs/vega-client/operations.md#channel-operations)

### Step 2 — Consistency review and readiness
Remove stale "provisional" and "API does not exist" statements, check the other parts against the
mapping, set the hub's `Status` to `Ready` and the same in `docs/agents/specs.md`.
Relies on: [specs.md](../../specs/vega-client/specs.md#fold-map)

## Files to Change
- `docs/agents/specs/vega-client/operations.md` — final operations
- `docs/agents/specs/vega-client/cli.md` — final command syntax
- `docs/agents/specs/vega-client/specs.md` — availability statement, status, reference
- `docs/agents/specs/vega-client/testing.md` — only if needed by the mapping
- `docs/agents/specs.md` — index status

## Notes
- The chat spec and the API token contract are not changed.
