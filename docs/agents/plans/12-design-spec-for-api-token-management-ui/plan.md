# Plan: Design spec for API token management UI

Issue: [12-design-spec-for-api-token-management-ui.md](../../issues/12-design-spec-for-api-token-management-ui.md)

## Overview
Add the token management UI as a new part of the API tokens spec hub, and settle the API points it
depends on. Documentation only: no code.

## Context
The hub's backend parts are `Ready`. All changes are under `docs/agents/specs/api-tokens/`, so the
architect owns the whole plan.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:582eab3e004e3aced12a589db809994386589b1ea30f12e979f21a593002b322`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Write the UI part
Create `ui.md` from the issue's Solution sections: page and navigation, list, create and resource
type registry, one-time secret, revocation, roles and errors, security, performance and
compatibility. Describe decisions, not code.

End it with `## Reference` (GitHub web URLs only: the frontend architecture page, the organizations
frontend page, owner context and caching) and `## Required tests` (the list under the issue's
Testing strategy, in both owner contexts).

Relies on: [api.md](../../specs/api-tokens/api.md), [model.md](../../specs/api-tokens/model.md#scoping-model)

### Step 2 — Update the hub and the API part
In `specs.md`: add `ui.md` to `## Parts`; add the Fold map row
`ui.md` → `docs/agents/modules/auth/api-tokens/frontend.md`; move the management UI from out of
scope to in scope (design only). Keep `Status` and `Folded by` unchanged.

In `api.md`:
- Write the route paths with the `.json` suffix, personal and organization.
- Create and revoke need the organization `admin` role; list needs membership.
- The list returns only tokens that are not revoked (adjust "returns every token" under Edge cases).
- Add a required test for each of the two new rules.

Relies on: [specs.md](../../specs/api-tokens/specs.md#fold-map), [api.md](../../specs/api-tokens/api.md)

## Files to Change
- `docs/agents/specs/api-tokens/ui.md` — new part
- `docs/agents/specs/api-tokens/specs.md` — Scope, Parts, Fold map
- `docs/agents/specs/api-tokens/api.md` — paths, roles, revoked tokens, required tests

## Notes
- This issue edits the spec it was planned against, so a spec drift check after the edits reports
  `spec changed since planning`. That is expected; `/plan-issue 12` can re-stamp the plan.
- `auth-guard.md` and the implementation issues need no change for the `.json` suffix, but #19
  must use it.
- No CI job runs on these files.
