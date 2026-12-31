# Issue: Fold API token spec into permanent docs

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description

This is the fold issue for the spec of #5. It moves the spec's durable content into `docs/agents` and removes the spec. The spec hub is the path in this issue's `**Spec hub:**` pointer — it does not exist yet, since this issue is blocked by every implementation issue #7 creates and runs last, once they're all closed.

## Solution

### What to do

Follow the fold step order documented in the hub's own lifecycle rules (`docs/agents/specs.md#lifecycle` and `#pipeline-specs`):

1. Run the `spec_fold_check` preflight before editing anything. Do not proceed while it refuses.
2. Write each destination named in the hub's `## Fold map`, with its provenance footer ``> Folded from spec `<hub path>` by #<this issue>.``. Fold the final state, in present tense, never pasted verbatim. Create a map destination that does not exist yet.
3. Remove the spec files (or the topic directory) and the hub's row from `docs/agents/specs.md`, last.

Never rewrite historical issues. A re-run with the same map changes nothing and never duplicates folded content or a footer.

### Acceptance criteria

- `spec_fold_check` passes before the edits, and `spec_fold_check --verify` passes on the PR.
- Every destination in the `## Fold map` carries its provenance footer.
- No spec file and no `docs/agents/specs.md` row for the hub remain.

### Notes

- No new code or tests: this issue moves documentation. Its own correctness check is `spec_fold_check`/`spec_fold_check --verify`, not a test suite.
- Backward compatibility: not applicable — folding only rewrites `docs/agents` content, no runtime behavior changes.
- Edge case worth calling out explicitly: if an implementation issue created by #7 is still open when this issue is attempted, `spec_fold_check`'s preflight is expected to refuse (per its own rule that the fold can't outrun an open issue still carrying the pointer) — that's expected, not a bug in this issue.

### Dependencies

Blocked by every implementation issue created by the implementation-split issue (#7) above (these edges are added once those implementation issues exist).
