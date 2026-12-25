# Plan: Generate API token design spec

Issue: [6-generate-api-token-design-spec.md](../../issues/6-generate-api-token-design-spec.md)

## Overview

The `api-tokens` spec hub and its five parts (token entity & scoping model, storage, auth guard,
create/list/revoke API, security notes) already exist on this branch, designing Vega's general,
resource-scoped API token mechanism for #5. Pure documentation: no backend code, no migration, no
endpoint. This plan's one remaining step is to verify the existing content against the issue's
acceptance criteria before the PR is opened.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)

Spec revision: `sha256:582eab3e004e3aced12a589db809994386589b1ea30f12e979f21a593002b322`

The spec wins on technical detail; the issue on scope.

## Context

#5 is the epic introducing API tokens; #6 (this issue) is its spec-generation sub-issue, blocked
by nothing, and is itself the thing that creates the hub. The fold sub-issue is #8
(`Folded by: #8`). The implementation-split issue #7 is blocked by this issue reaching
`Status: Ready`. A separate issue, #12, was split off to add a token-management UI part to this
same hub once it exists — **not** this plan's job.

The prior plan (written before the hub existed, per discuss-issue's "proceed without the spec"
choice) was re-planned after the hub and its parts were drafted directly, so this plan could carry
a proper `Spec:` stamp — the prior plan had none, since there was nothing to stamp yet when it was
written.

## Implementation Steps

### Step 1 — Verify the hub and parts against the issue's acceptance criteria

Confirm, without changing anything unless a gap is found:

- The hub exists at `docs/agents/specs/api-tokens/specs.md` with `Status: Ready`, `Origin: #6`,
  `Folded by: #8`.
- Every part it lists (`model.md`, `storage.md`, `auth-guard.md`, `api.md`, `security.md`) exists
  and ends with `## Reference` and `## Required tests`.
- The `## Fold map` covers every part and every hub `##` section except `## Parts` and
  `## Fold map` itself.
- `docs/agents/specs.md`'s "Active specs" table carries the hub's row.
- The named edge cases, security and performance points (token expiry, revocation in flight, more
  than one token per resource, list never returns the raw secret, timing-safe comparison, indexed
  lookup, rate-limiting, global-admin visibility) are each addressed by name in some part —
  resolved, or explicitly carried forward as a named open question.
- The scoping-model part (`model.md`) states how a token relates to the existing owner-context
  (user/organization) model, and no part introduces a UI/frontend concern.

Relies on: [specs.md](../../specs/api-tokens/specs.md) (whole hub) and all five parts it lists.

## Files to Change

None expected — the content was already written. This step only verifies it; any gap found is
fixed in the same part file it belongs to.

## Notes

- Planned after the spec already existed (re-planned via the stale-plan recovery, replacing the
  prior "planned without the spec" plan), so this plan carries a `Spec:`/`Spec revision:` stamp the
  prior one could not.
- Rate-limiting of token usage and whether a global admin can view/revoke another user's tokens are
  explicitly allowed to be carried into the spec as **named open questions** rather than resolved
  by this plan (per the issue's Scope section) — `security.md` already does this; do not treat it
  as a gap.
- No `## CI Checks` section: this plan touches only `docs/agents/`, and no CI job in
  `.circleci/config.yml` targets documentation.
