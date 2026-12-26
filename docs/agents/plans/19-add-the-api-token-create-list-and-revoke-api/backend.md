# Backend Plan: Add the API token create, list and revoke API

Main plan: [plan.md](plan.md)

## Context
The `ApiToken` entity (`backend/src/auth/entities/api-token.entity.ts`) and its migration exist. This adds the API only; Bearer authentication (#20), UI (#23) and rate limiting (#21) are out of scope.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:d3c5d31cb5b00562ca117b5cda6236eb0104fedb03b840d67d893b7d556fce7b`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Flat owner-scoped collection decorator
`@OwnerScopedController('api-tokens')` would serve `/api-tokens/.json`. Add a sibling (e.g. `OwnerScopedCollection(base)`) in `core/owner-scoped.decorator.ts` that applies `Controller(['', 'orgs/:orgId'])`, `OwnerScoped()`, `CachePolicy(CacheClass.UserScoped)` and an owner invalidation with an explicit base. Extend the `owner` kind of `CacheInvalidation` with an optional `base`; `ownerPaths` in the interceptor uses it, falling back to the controller prefix. The result is `/api-tokens` or `/orgs/<id>/api-tokens`, which the proxy clears together with `<path>.json`. Spec both the decorator and the interceptor.

Relies on: [api.md](../../specs/api-tokens/api.md#paths-and-roles)

### Step 2 — Token API, specs and docs
In `backend/src/auth/`:
- `dto/create-api-token.dto.ts`: `label` (trimmed, non-empty, <= 255 code points, no control characters), `resourceType` (same, <= 64), `resourceId` (JSON integer, 1..`MAX_ID`). Use `core/string-validators.ts`.
- `api-token.service.ts`: create (`vga_` + `randomBytes(48).toString('hex')`, store only `hashToken()`, owner columns via `ownerWhere()`, unused one `NULL`, `createdByUserId` = caller), list (owner, not revoked, id ascending), revoke (set `revokedAt` only when null, under the owner; an already revoked owned token is `204`; no owned row is `ownerNotFound()`).
- `api-token-response.ts`: allowlist serializers, camelCase. Create returns `{ id, token, label, resourceType, resourceId, createdAt }`; list items `{ id, label, resourceType, resourceId, createdAt, lastUsedAt }`.
- `api-token.controller.ts`: thin, registered in `auth.module.ts`. Routes `GET`/`POST api-tokens.json` and `DELETE api-tokens/:id.json`; `@MinOrgRole(OrgRole.ADMIN)` on writes; `@StrictBody()`; `@CurrentOwner()`; `@CurrentUser()` for the creator; `parseId()` for `:id`; `204` on revoke.

Specs in `backend/tests/auth/`, following the `tests/todo/` e2e pattern (fake repositories): the hub's required tests for `api.md` (except in-flight revocation) and `storage.md`, roles, cross-owner and cross-organization `404`, global admin gets no bypass, validation errors, cache and invalidation headers, a Bearer-only request answers `401`, and a log-capture test that the secret is never logged. Add `ApiTokenController` to `KNOWN_CONTROLLERS`.

Docs: add `docs/agents/backend/routes/api-tokens.md` and link it from `docs/agents/backend/routes.md`; update `docs/agents/specs/api-tokens/api.md` (mounting, validation) and `docs/agents/architecture/owner-context.md` and `caching.md` (new decorator, explicit base).

Relies on: [api.md](../../specs/api-tokens/api.md), [storage.md](../../specs/api-tokens/storage.md), [security.md](../../specs/api-tokens/security.md#logging), [model.md](../../specs/api-tokens/model.md)

## Files to Change
- `backend/src/core/owner-scoped.decorator.ts`, `cache-invalidation.decorator.ts`, `cache-invalidation.interceptor.ts`: flat collection decorator and explicit base.
- `backend/src/auth/api-token.{controller,service}.ts`, `api-token-response.ts`, `dto/create-api-token.dto.ts`, `auth.module.ts`: the API.
- `backend/tests/auth/`, `backend/tests/core/`: specs.
- `docs/agents/`: the pages listed in Step 2.

## CI Checks
- `backend`: `docker-compose run --rm vega_tests yarn coverage` (CI job: `backend_tests`)
- `backend`: `docker-compose run --rm vega_tests yarn lint` (CI job: `backend_checks`)

## Notes
- No Navi change is expected (`user-scoped` is never warmed); the `cache` agent reviews the cache classes, read-only.
- This PR edits the spec, so the stamped revision will differ afterwards. A later dispatch in the PR phase may report "spec changed since planning"; re-stamping is then the fix.
