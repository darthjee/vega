# Plan: Fold API token spec into permanent docs

Issue: [8-fold-api-token-spec-into-permanent-docs.md](../../issues/8-fold-api-token-spec-into-permanent-docs.md)

## Overview

Carry out the spec's `## Fold map`: write each destination with its provenance footer, repoint the
links that target the spec, then remove the spec and its index row. Documentation only.

## Context

Every API token implementation issue is closed and `spec_fold_check` passes. Folded content
describes what the merged code does, in present tense; where spec and code differ, the code wins.
No specialist owns `docs/agents`, so the architect carries out the whole plan.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:75c26451cc34d73826d45b44294c217e49dbbaa29d15fb6b8e594e67dad0732c`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Write the fold map destinations

Run `spec_fold_check docs/agents/specs/api-tokens/specs.md 8` first. Create or update each
destination, ending every section that receives content with
``> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.``.

Relies on: [specs.md](../../specs/api-tokens/specs.md#fold-map) and every part it lists.

### Step 2 — Repoint links and remove the spec

Replace links into `specs/api-tokens/` with links to the new pages, add the new pages to their
indexes, delete `docs/agents/specs/api-tokens/`, and remove its row from `docs/agents/specs.md`.
Then run `spec_fold_check --verify`.

## Files to Change

- `docs/agents/modules/auth/api-tokens.md` — new: entity, storage and guard
- `docs/agents/modules/auth/api-tokens/frontend.md` — new: management UI
- `docs/agents/architecture/security/api-tokens.md` — new: security notes
- `docs/agents/backend/routes/api-tokens.md` — merge the API contract
- `docs/agents/modules/auth.md`, `docs/agents/architecture/security.md` — link the new pages
- `docs/agents/architecture/backend/guards.md` — repoint the spec link
- `docs/agents/specs.md` — remove the row
- `docs/agents/specs/api-tokens/` — delete

## Notes

- Rejected alternatives, rollout order and the list of required tests are not carried over.
