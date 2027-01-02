# Plan: Vega client: fold the spec into permanent docs

Issue: [71-vega-client-fold-the-spec-into-permanent-docs.md](../../issues/71-vega-client-fold-the-spec-into-permanent-docs.md)

## Overview

Fold the durable content of the vega-client spec into `docs/agents`, following the hub's fold map,
then remove the spec. Documentation only, owned by the architect.

## Context

The CLI and its user guide are merged. `spec_fold_check` passed before the edits.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:76f170ad13c13b2f46261616ca05ad4279d6c194ae5152a5cafbee6e8e2fb162`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Write the fold map destinations

Write each destination in present tense, matching the shipped code, with its provenance footer.
Merge into the existing `vega-client/operations.md`; only add the footer to `user-guide.md`.
Relies on: the hub's [Fold map](../../specs/vega-client/specs.md#fold-map) and every part.

### Step 2 — Remove the spec and fix links

Update the indexes and `folder-structure.md`, then remove the spec files and the `specs.md` active
row (adding a completed row), and run `spec_fold_check --verify`.

## Files to Change

- `docs/agents/vega-client.md` — new hub
- `docs/agents/vega-client/{cli,configuration,packaging}.md` — new
- `docs/agents/vega-client/{operations,user-guide}.md` — merge and footer
- `docs/agents/{index,summary,folder-structure,specs}.md` — links and rows
- `docs/agents/specs/vega-client/` — removed
