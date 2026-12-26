# Architect Plan: Add the API token management UI

Main plan: [plan.md](plan.md)

## Shared contracts

Document the names in [plan.md](plan.md#shared-contracts) as the frontend builds them.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:4665ec46a40591a4defc20d398d4ea53fc0b42464d3b85021875d5e4a3f61bb2`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Add the issue's decisions to the spec
Fold the issue's `## Decisions` section into the matching sections of `ui.md`, including its extra
required tests and the extra error rows.
Relies on: [ui.md](../../specs/api-tokens/ui.md)

### Step 2 — Update the frontend architecture doc
Add the route, the page, the permission action and how a module registers a resource type. Do not
create `modules/auth/api-tokens/frontend.md`: that belongs to the fold (#8).

## Files to Change
- `docs/agents/specs/api-tokens/ui.md` — decisions
- `docs/agents/architecture/frontend.md` — new page and registry
