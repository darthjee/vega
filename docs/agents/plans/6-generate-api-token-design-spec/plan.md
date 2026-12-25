# Plan: Generate API token design spec

Issue: [6-generate-api-token-design-spec.md](../../issues/6-generate-api-token-design-spec.md)

## Overview

Creates the `api-tokens` spec hub at `docs/agents/specs/api-tokens/specs.md` and its parts,
designing Vega's general, resource-scoped API token mechanism for #5: the token entity and its
scoping model, storage (hashing/rotation), a non-cookie (Bearer-style) authentication guard, the
create/list/revoke API, and security notes — informed by, but not copying, Kerghan's precedent.
Pure documentation: no backend code, no migration, no endpoint is written by this plan.

## Context

#5 is the epic introducing API tokens; #6 (this issue) is its spec-generation sub-issue, blocked
by nothing, and is itself the thing that must create the hub — the hub does not exist yet, which
is expected. The fold sub-issue is #8 (`Folded by: #8`). The implementation-split issue #7 is
blocked by this issue reaching `Status: Ready`. A separate issue, #12, was split off to add a
token-management UI part to this same hub once it exists — **not** this plan's job.

Vega already has a reusable hashed-token pattern (`backend/src/auth/entities/hashed-token.base.ts`,
subclassed by `RefreshToken`) and a shared hashing helper (`backend/src/core/token-hash.ts`, wrapped
by `TokenService#hashToken`) that the new entity and storage part should build on. Vega also already
has a user-or-organization ownership model (`docs/agents/architecture/owner-context.md`) that every
owner-scoped route resolves through one place — the scoping-model part must say how a
resource-scoped token's access relates to it.

## Steps

- [01 — Create the hub skeleton](plan/01-create-hub-skeleton.md)
- [02 — Write the token entity & scoping-model part](plan/02-write-model-part.md)
- [03 — Write the storage part](plan/03-write-storage-part.md)
- [04 — Write the auth-guard part](plan/04-write-auth-guard-part.md)
- [05 — Write the create/list/revoke API part](plan/05-write-api-part.md)
- [06 — Write the security notes part](plan/06-write-security-part.md)
- [07 — Finalize the fold map, flip Status to Ready, and index the hub](plan/07-finalize-hub.md)

## Notes

- Planned without the declared spec at `docs/agents/specs/api-tokens/specs.md` by user choice in
  discuss-issue — it does not exist yet because generating it is this issue's own deliverable.
- Kerghan (the comparable system checked for precedent — all-or-nothing per-user tokens,
  cookie-only auth, no Bearer support, itself flagged there as needing its own security review) is
  a separate codebase not present in this repo; its precedent is taken from the issue body only,
  not re-verified against its source.
- Rate-limiting of token usage and whether a global admin can view/revoke another user's tokens
  are explicitly allowed to be carried into the spec as **named open questions** rather than
  resolved by this plan (per the issue's Scope section) — do not block on deciding them.
- The token format, hashing/storage scheme, and transport header/scheme are the spec's own
  decisions to make (with a short "Alternatives considered" note per part), not pre-decided here.
- No `## CI Checks` section: this plan touches only `docs/agents/`, and no CI job in
  `.circleci/config.yml` targets documentation.
