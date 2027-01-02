# architect Plan: Vega client: write the user guide

Main plan: [plan.md](plan.md)

## Shared contracts

The guide shows only shipped behavior and the commands listed in [plan.md](plan.md#shared-contracts).

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:24cc083e994be447a52c03abbbabf880b5756f5cebef8195109a47178d239128`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Write the guide
`docs/agents/vega-client/user-guide.md`, in the seven sections of the spec outline plus a short
walkthrough, verified against `vega-client/src/`.
Relies on: [user-guide.md](../../specs/vega-client/user-guide.md), [cli.md](../../specs/vega-client/cli.md), [configuration.md](../../specs/vega-client/configuration.md), [operations.md](../../specs/vega-client/operations.md), [packaging.md](../../specs/vega-client/packaging.md)

### Step 2 — Fold map and links
Note in the hub's fold map that the written guide stays; link it from `index.md` and `summary.md`;
add the documentation folder to `folder-structure.md`.

## Files to Change
- `docs/agents/vega-client/user-guide.md` — new guide
- `docs/agents/specs/vega-client/specs.md` — fold map row note
- `docs/agents/index.md`, `docs/agents/summary.md`, `docs/agents/folder-structure.md` — links
