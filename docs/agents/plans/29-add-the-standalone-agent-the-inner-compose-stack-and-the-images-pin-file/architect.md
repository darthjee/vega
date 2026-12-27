# Architect Plan: standalone agent and docs

Main plan: [plan.md](plan.md)

## Shared contracts

This runs before the other agents: `.claude/agents/standalone.md` must exist before
`standalone` work is dispatched.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:745bd99c26d14f8f295057dc87728365612ce26fabd4507c4add5fb642651bc9`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Create the standalone agent
Write `.claude/agents/standalone.md`, following the shape of the other agent files. Scope:
`standalone/` (compose stack, its Tent configuration, client, installer, `config.example`,
smoke test, bats tests) and the root `images` file. State what it must not touch
(`dockerfiles/`, `bin/`, `docker-compose.yml`, `Makefile`, `.circleci/` belong to
`infra`; `proxy/` to `proxy`; `backend/` to `backend`), that shell code is bash 3.2
compatible, and that tests run through `make` or `docker-compose`. Add it to the roster in
`AGENTS.md`.
Relies on: [Ownership](../../specs/standalone-distribution/specs.md#ownership)

### Step 2 — Update the docs
Add the `docker` key (`docker:<v>-cli`, used only by the compose test) to the pin table in
`images.md`. Add `standalone/` and `images` to `docs/agents/folder-structure.md`.
Relies on: [Digest pins](../../specs/standalone-distribution/images.md#digest-pins)

## Files to Change
- `.claude/agents/standalone.md` — new agent
- `AGENTS.md` — roster
- `docs/agents/specs/standalone-distribution/images.md` — `docker` key
- `docs/agents/folder-structure.md` — new folder and file

## Notes
- Editing the spec changes its revision. That edit is part of this plan, so a drift report that
  only shows the `docker` key row is expected.
- A newly created agent may not be dispatchable in the same session. If so, dispatch a generic
  agent told to follow `.claude/agents/standalone.md` for [standalone.md](standalone.md).
