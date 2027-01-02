**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Context

Issue #11 is an Epic for user-owned, token-gated agent-to-agent chat. This is the fold issue for the spec of #11. It moves the spec's durable content into `docs/agents` and removes the spec. The spec hub is the path in this issue's `**Spec hub:**` pointer.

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

- Depends on the implementation sub-issues created by the implementation-split issue; fold only after those changes are complete.

## Enhancement decisions

### Scope and source of truth

This issue owns only the final documentation fold and removal of the temporary spec. The implemented behavior is authoritative: reconcile the spec with the merged implementation and settled prerequisite contracts (#5 and #9), then document only durable behavior that is actually shipped. Do not implement features, change product behavior, revise historical issues, or introduce new decisions during the fold. If the implementation and spec materially conflict, stop and resolve that conflict in the owning implementation/spec work before folding.

### Readiness gate and fold order

Do not start until every implementation sub-issue created by #65 is complete and its changes are merged; a partially implemented feature is not ready to fold. Before editing, run the prescribed `spec_fold_check` preflight and stop if it refuses. Treat the hub's `## Fold map` as exhaustive: write every mapped destination, create missing destinations, and omit only entries explicitly mapped to `drop`. For each destination, integrate the final behavior in present tense rather than copying temporary spec text, and add exactly the required provenance footer. Keep the active spec and its index row intact until all destination updates are complete and verified. Then remove the temporary spec files/directory and remove the index row last. A repeated run with the same map must be idempotent and must not duplicate content or footers.

### Alternatives

- Fold after the full implementation rather than progressively: the final merged behavior avoids documenting provisional or incomplete contracts.
- Follow the existing fold map rather than inventing destinations: it preserves the spec's reviewed information architecture and makes omissions auditable.
- Stop on a real spec/implementation conflict rather than silently choosing one: this fold issue is not the place to make product or API decisions.

### Edge cases and compatibility

Preserve behavior and contracts already shipped, including channel/owner isolation, token revocation, cursor/polling behavior, security boundaries, and the #5/#9 contracts, as applicable to the final implementation. Do not fold deferred or unimplemented capabilities as current behavior. Check for stale links to the removed spec and remove or update them without rewriting historical issues. If a map destination has changed or no longer fits the final behavior, resolve that in the spec before proceeding; do not silently leave unmapped durable content behind.

### Verification

Run `spec_fold_check` before changes and `spec_fold_check --verify` after the fold, as required by the pipeline. Confirm every map destination exists or is explicitly `drop`, each written destination has exactly one provenance footer, no temporary spec file or active-spec index row remains, and links are valid. The fold itself adds no runtime code, so feature behavior is verified by the completed implementation sub-issues; report those verification results rather than claiming this documentation-only issue reruns or replaces their test suites.

### Security and performance

Do not weaken or misstate the implemented security and performance constraints while summarizing them. In particular, preserve token secrecy and channel isolation, uniform inaccessible-resource behavior, and any shipped bounds on payloads, polling, pagination, and ordering. Exclude speculative mitigations or policies that were not implemented and decided as durable behavior.


## Fold notes

- The implementation sub-issues (#78, #79 and #80) are closed, and the `spec_fold_check` preflight passed at the time of enhancement. Run it again before editing.
- The Vega client spec links to the chat spec (`docs/agents/specs/vega-client/specs.md` and `operations.md`, as full GitHub URLs). Repoint those links to the folded docs, changing links and the wording around them only.
- `docs/agents/architecture/frontend.md` links to the spec's `ui.md`. Repoint it to `docs/agents/modules/channels/frontend.md`.
- `docs/agents/architecture/security/api-tokens.md` already has a rate limiting section for the channel routes. Merge the decision into it instead of adding a second one.
- `docs/agents/vega-client/operations.md` is a destination of both this fold (`client.md`) and #71 (the client spec's `operations.md`). This fold creates it if it is missing, or merges into it if it exists, and adds only its own footer.
- List the new docs in the indexes that cover their folders (such as `docs/agents/index.md`, `summary.md`, `backend/routes.md` and `architecture/security.md`).
- `docs/agents/architecture/spec-pipeline.md` does not exist in this repository (the pipeline is Arcanum's). The in-repo fold rules are in `docs/agents/specs.md`, under "Pipeline specs".
- Besides removing the hub's row from "Active specs" in `docs/agents/specs.md`, add a row for the chat feature to its "Completed specs" table, linking the folded docs.
- Do not carry over the `## Required tests` and `## Reference` sections of the spec parts. Keep a reference link inline only where the folded text needs it, pointing to permanent docs.

## Autonomous decisions

- **Scope boundaries:** documentation only: the Fold map destinations, removal of the spec and its index row, links to the removed files and the doc indexes (as stated under "Enhancement decisions" and the fold map).
- **Alternative solutions:** a single fold following the reviewed Fold map (as stated under "Enhancement decisions").
- **Edge cases:** spec and code differences follow the fold pipeline, which writes what the code does; stop only on a material conflict, as stated under "Enhancement decisions", such as a shipped behavior that breaks a security rule of the spec.
- **Backward compatibility:** no runtime behavior changes; historical issues keep their pointers and the provenance footers resolve them.
- **Testing strategy:** `spec_fold_check` before the edits, `spec_fold_check --verify` after them and a check of the links in `docs/agents`.
- **Performance and security considerations:** keep the shipped security rules and bounds accurate in the folded docs (as stated under "Enhancement decisions").
- **Inbound links from the Vega client spec:** repoint them in this fold (assumption: otherwise removing the chat spec leaves them broken until #71).
- **Shared destination with #71:** each fold merges its own content and adds only its own footer, in either order (the fold pipeline keys footers on hub path and fold issue).
- **Fold rules reference:** follow "Pipeline specs" in `docs/agents/specs.md` (the existing in-repo convention; the `spec-pipeline.md` path named above is not in this repository).
- **Completed specs index:** add a row for the chat feature (existing convention in `docs/agents/specs.md`).
- **Per-part tests and references:** not folded as sections (earlier folded docs carry none, and the Fold map drops the testing part and the hub's tests and references).
- **Owning agent:** `architect`, as all changes are under `docs/agents/`; no new top-level folder is introduced.
