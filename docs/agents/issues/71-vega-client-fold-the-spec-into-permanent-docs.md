**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Once the CLI is implemented and its user guide is written, the lasting content of the spec moves into `docs/agents` and the temporary spec is removed.

This is the fold issue for the spec of #9. It moves the spec's durable content into `docs/agents` and removes the spec. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## What to do

Follow the fold step order in `docs/agents/architecture/spec-pipeline.md#fold`:

1. Run the `spec_fold_check` preflight (#946) before editing anything. Do not proceed while it refuses.
2. Write each destination named in the hub's `## Fold map`, with its provenance footer ``> Folded from spec `<hub path>` by #<this issue>.``. Fold the final state, in present tense, never pasted verbatim. Create a map destination that does not exist yet.
3. Remove the spec files (or the topic directory) and the hub's row from `docs/agents/specs.md`, last.

Never rewrite historical issues. A re-run with the same map changes nothing and never duplicates folded content or a footer.

## Acceptance criteria

- `spec_fold_check` passes before the edits, and `spec_fold_check --verify` passes on the PR.
- Every destination in the `## Fold map` carries its provenance footer.
- No spec file and no `docs/agents/specs.md` row for the hub remain.

## Dependencies

Blocked by the implementation split (#70), every implementation issue it creates, and the user guide (#72). Do not fold until the CLI implementation and guide are complete and their changes are merged.

## Enhancement decisions

### Scope and source of truth

This issue owns only the final documentation fold and removal of the temporary spec. The merged CLI and its settled prerequisite/API contracts are authoritative; reconcile the spec with the shipped behavior, then document only durable behavior that is actually implemented. Do not implement features, change product behavior, revise historical issues, or introduce new decisions during the fold. If the implementation and spec materially conflict, stop and resolve that conflict in the owning implementation/spec work before folding.

### Readiness gate and fold order

Run the fold only after #70 has created the implementation issues, every resulting implementation issue is complete and merged, and #72's user guide is complete and merged. Before editing, run the prescribed `spec_fold_check` preflight and stop if it refuses. Treat the hub's `## Fold map` as exhaustive: write every mapped destination, create missing destinations, and omit only entries explicitly mapped to `drop`. For each destination, integrate the final behavior in present tense rather than copying temporary spec text, and add exactly the required provenance footer. Keep the active spec and its index row intact until all destination updates are complete and verified. Then remove the temporary spec files/directory and remove the index row last. A repeated run with the same map must be idempotent and must not duplicate content or footers.

### Alternatives and selected approach

- Fold after the complete implementation and guide rather than progressively: this prevents permanent docs from describing provisional behavior and ensures examples match the shipped CLI.
- Follow the reviewed fold map rather than inventing destinations during the fold: the map is the agreed content boundary and makes omissions auditable.
- Treat shipped behavior as authoritative, but stop on a material conflict rather than silently changing either the product or the docs: the fold issue is not a venue for product/API decisions.

### Edge cases, compatibility, and security

Preserve the actual shipped CLI contract, including token sourcing and secrecy, Bearer authentication, token scope, command/output behavior, error handling, and any request/response bounds. Do not document deferred or unimplemented capabilities as current behavior, and do not alter the existing API or standalone `vega` command. Update stale links to the removed spec where appropriate, but never rewrite historical issues. If a map destination no longer fits the final behavior or durable content has no destination, stop and resolve the map/spec in the owning work before proceeding. Do not weaken or overstate shipped security or performance guarantees while summarizing them.

### Verification

Run `spec_fold_check` before changes and `spec_fold_check --verify` after the fold. Confirm that every map entry is handled (or explicitly dropped), every written destination has exactly one provenance footer, no temporary spec file or active-spec index row remains, and links are valid. This documentation-only fold does not replace the implementation issues' tests; report their completed verification rather than claiming this issue reruns or replaces feature tests.


## Autonomous decisions

- **Readiness:** the fold can run now: #70, #72, #84, #85 and #86 are closed and merged, and the `spec_fold_check` preflight passed during this enhancement (the fold still runs it again before editing).
- **Existing `vega-client/operations.md`:** merge into it, without replacing it. It already holds the client's HTTP contract and the provenance footer of #66: keep that content and footer, add only what is missing from the spec part (for example response validation, output escaping, the response size limit and argument checks), and add the footer of #71.
- **Overlap with the user guide:** `vega-client/cli.md`, `configuration.md` and `operations.md` state the contract and rules, and link to `user-guide.md` for usage, examples and exit codes instead of repeating them (an existing convention, already followed by `operations.md`).
- **`user-guide.md`:** its content stays as written by #72 and the spec outline is not copied; it only receives the provenance footer of #71, as every mapped destination must carry one.
- **`204` answers:** not documented as writing `{}`. The shipped client treats an empty success body as an invalid response (exit `8`) and none of the three operations answers `204`, so this is not a material conflict: the fold writes what the code does.
- **Per-part `Required tests` and `Reference` sections:** not carried into the permanent docs (the map drops `testing.md` and the hub's own sections of those names; permanent docs describe behavior, not history).
- **Indexes and links:** add the new `vega-client.md` hub and parts to `docs/agents/index.md` and `summary.md`, link the parts from the hub, and repoint the spec link in `docs/agents/folder-structure.md` (assumption: smallest change that keeps the new docs reachable and no link broken).
- **`specs.md`:** remove the active row, leave "none" in the active table and add a "Completed specs" row that links only permanent docs, never the removed spec path (existing convention; `spec_fold_check --verify` rejects a table row naming the spec).
- **Scope in the `vega-client.md` hub:** state the shipped capabilities and the lasting limits of the client in present tense (for example Bearer tokens only, no token management, no arbitrary requests, no client library, no registry publication); leave out constraints that only bound the implementation work, such as not changing the existing API (the fold writes the final state, as `spec-pipeline.md` describes).
- **New top-level folder:** not applicable (the fold only touches `docs/agents`; `vega-client/` already exists with its own agent).
