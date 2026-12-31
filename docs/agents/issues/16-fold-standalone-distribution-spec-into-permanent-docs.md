**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

# Fold standalone distribution spec into permanent docs

## Context

#10 adds a Vault-based standalone distribution to vega, designed in a temporary spec.

This is the fold issue for the spec of #10. It moves the spec's durable content into `docs/agents` and removes the spec. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## What to do

Follow the fold step order in `docs/agents/specs.md` (Lifecycle and Pipeline specs):

1. Run the `spec_fold_check` preflight before editing anything. Do not proceed while it refuses.
2. Write each destination named in the hub's `## Fold map`, with its provenance footer ``> Folded from spec `<hub path>` by #<this issue>.``. Fold the final state, in present tense, never pasted verbatim. Create a map destination that does not exist yet.
3. Remove the spec files (or the topic directory) and the hub's row from `docs/agents/specs.md`, last.

Never rewrite historical issues. A re-run with the same map changes nothing and never duplicates folded content or a footer.

## Acceptance criteria

- `spec_fold_check` passes before the edits, and `spec_fold_check --verify` passes on the PR.
- Every destination in the `## Fold map` carries its provenance footer.
- No spec file and no `docs/agents/specs.md` row for the hub remain.

## Dependencies

Blocked by every implementation issue created by the implementation split of #10.

## Scope boundaries

This PR only folds the standalone distribution specification into permanent documentation. It does not change implementation behavior, add or remove features, rewrite implementation issues or commits, or alter the spec for any reason other than the already-required map output.

## Edge cases

- The spec must be `Ready` or `Implementing` and the preflight must pass before any edit.
- The fold must be idempotent: an existing destination is merged and updated in place, with one provenance footer for the receiving section; the spec must not be duplicated or appended again on a rerun.
- New destination directories and files are allowed when named by the fold map.
- `## Reference` and issue/commit citations are dropped from permanent docs; implementation references may remain only when they describe current behavior.
- The spec directory and its index row are removed only after every destination is written and verified.
- Closed or historical issues that point to the spec stay untouched.

## Backward compatibility

The fold does not change runtime code or configuration. Permanent documentation must preserve the spec's final behavior and remain link-valid after the temporary spec is removed.

## Alternative solutions

- **Follow the declared fold map**: selected. It is the repository's pipeline contract, gives each section a named destination and makes the result verifiable.
- **Write one standalone document manually**: rejected because it would discard the map's ownership and destination split across backend, frontend-adjacent infrastructure, proxy and security docs.
- **Leave the temporary spec in place**: rejected because permanent docs would remain duplicated and the spec lifecycle explicitly ends with the fold.

## Testing strategy

Before editing, run `spec_fold_check` for the hub and issue. After editing, run `spec_fold_check --verify` and verify that every map destination exists, that each receiving section has exactly one provenance footer, and that no temporary spec file or index row remains. Check local Markdown links and run the project documentation/content checks available in the repository; a fold-only PR does not require new runtime behavior tests.

## Performance and security considerations

This is documentation-only work, so it adds no runtime load or attack surface. The PR must not copy secrets, credentials or environment values into permanent docs; only the final documented configuration behavior belongs in destinations.

## Solution

Points to handle while carrying out the fold map, given the current state of the repository:

- All implementation issues of #10 are closed, and the `spec_fold_check` preflight passes (checked while refining this issue; run it again before editing).
- `docs/agents/architecture/infra/standalone.md` already documents the standalone release jobs, tests and images, while the fold map sends the release content to `docs/agents/architecture/infra/releases.md`. Move its `Standalone release` section into `releases.md`, merged with the spec content, and leave a link behind. `Standalone tests` and `Standalone images` stay where they are; the new `standalone/` pages link to them instead of repeating them. Update the links that target the moved section (`docs/agents/architecture/infra.md`).
- `docs/agents/environment-variables.md`, `docs/agents/architecture/security/csrf.md` and `docs/agents/architecture/infra.md` already cover parts of the content: merge into what is there.
- Comments in code point at spec files that the fold removes. Repoint each to its permanent destination, changing comment lines only: `bin/build_standalone.sh`, `bin/release_vega.sh`, `bin/release_standalone.sh`, `bin/release_standalone_assets.sh`, `bin/lib/release.sh`, `bin/lib/platform_image.sh`, `dockerfiles/standalone/Dockerfile`, `standalone/bin/vega`, `standalone/vault/docker-compose.yml` and `standalone/scripts/smoke_test.sh` (check again with a search for `specs/standalone-distribution`).
- Rewrite the Vault entry of `docs/agents/external.md` to describe vega and link `standalone.md`, as the hub requires.
- Link the new pages from `docs/agents/index.md`, `docs/agents/summary.md` and `docs/agents/folder-structure.md`.

## Autonomous decisions

- **Existing standalone page:** The fold map's destinations are followed; only the release section moves out of `architecture/infra/standalone.md`, the rest stays and is linked (assumption: smallest change that honours the map without duplicating content).
- **Code comments pointing at the spec:** Repoint them in the same PR, comment lines only (assumption: keeps links valid without changing behaviour).
- **Spec and implementation differences:** Permanent docs describe the current behaviour of the code; any difference found is noted in the PR description, with no code change (the issue asks for the final state and excludes behaviour changes).
- **Completed specs table:** Only the hub's row is removed, no `Completed specs` row is added (the pipeline lifecycle in `docs/agents/specs.md` and the acceptance criteria).
- **Ownership of the work:** The architect writes `docs/agents/`; comment edits go to `infra` (`bin/`, `dockerfiles/`) and `standalone` (`standalone/`) (existing agent scopes).
- **Scope:** Fold only the declared standalone spec map and remove it after the map is verified (assumption: the issue should not include implementation follow-up work).
- **Destination strategy:** Follow the hub's `## Fold map`, creating only missing destinations and merging final-state content rather than copying temporary-spec text (declared by the spec pipeline).
- **Idempotency:** Re-running the same fold must not duplicate content or provenance footers (assumption: the existing issue's rerun requirement is part of the smallest safe implementation).
- **Historical references:** Never rewrite historical issues or carry spec-reference citations into permanent docs (declared by repository lifecycle rules).
- **Verification:** Require both preflight and `--verify`, plus link and final-tree checks (assumption: these are the least-cost checks that prevent an incomplete or broken fold).

## Follow-ups

- The `deku-swarm` and `navi-client` entries of `docs/agents/external.md` still describe how another project (Kerghan) uses them; correcting them is outside this fold.
