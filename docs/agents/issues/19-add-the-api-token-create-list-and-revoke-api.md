**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Context

A user needs to create, list and revoke their own or their organization's API tokens. These routes use the normal cookie session only.

This issue implements part of the spec for #7. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where this issue records a decision the hub does not cover, update the hub in the same PR.

**Implements:** [api.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/api.md), [storage.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/storage.md), and the logging and admin visibility notes of [security.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/security.md)

## What to do

- Add the owner-scoped controller and service for `/api-tokens` and `/orgs/:orgId/api-tokens`: create, list, revoke. Keep the controller thin.
- Generate tokens as `vga_` plus 96 hex characters, store only the `hashToken()` digest, never rotate.
- Set `created_by_user_id` to the caller on create.
- Validate only the shape of `resourceType` (non-empty, length-limited) and `resourceId` (positive integer). No resource type exists yet; consuming routes check ownership and scope later.
- These routes never accept token authentication: a token cannot manage tokens.
- Global admins get no access to other owners' tokens.
- Declare the cache class on every route (the list is user-scoped), and keep the cache warmer configuration in sync.
- Never log the raw secret.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

Agents: `backend`, then `cache` for the cache warmer and cache class review.

## Acceptance criteria

- The hub's `Required tests` in `api.md` and `storage.md` pass. The in-flight revocation test needs Bearer authentication, so it belongs to that issue.
- The list response never contains the secret or the hash.
- The route documentation is updated.

## Dependencies

Blocked by the `ApiToken` entity and migration.

## Decisions

### Scope

- Out of scope: Bearer authentication (#20), the management UI (#23), rate limiting (#21), pagination, label editing, a cap on tokens per owner, and any check that the scoped resource exists.
- The controller and service live in the Auth module, next to the `ApiToken` entity.

### Mounting

`@OwnerScopedController('api-tokens')` cannot serve the collection URLs: a route under that prefix would become `/api-tokens/.json`.

- Add a sibling of that decorator in `core/` for flat collections. It mounts the controller at the root and under `orgs/:orgId`, and still bundles owner scoping, the `user-scoped` cache class and owner invalidation with an explicit base (`api-tokens`).
- Routes are `api-tokens.json` and `api-tokens/:id.json`.
- A write invalidates `/api-tokens` or `/orgs/<id>/api-tokens`, which also clears `<path>.json`.
- Rejected: a plain controller declaring each decorator by hand, since the pieces could then drift apart.

### Validation

The body is taken through `@StrictBody()`, so unknown fields (owner fields included) answer `400`.

- `label`: string, trimmed, non-empty, at most 255 code points, no control characters. Duplicates are allowed.
- `resourceType`: string, trimmed, non-empty, at most 64 code points, no control characters. No list of allowed values.
- `resourceId`: a JSON integer from 1 to `MAX_ID`. A numeric string answers `400`.

### Edge cases

- Revoking sets `revoked_at` only when it is still empty, so a second revoke answers `204` and keeps the first timestamp.
- A malformed, unknown, foreign or wrong-context id answers the uniform `404`.
- The list is ordered by id, ascending.

### Compatibility

- Additive only: new routes, no migration, no change to existing behavior.
- Request and response fields are camelCase, as the hub defines them, although earlier routes answer in snake_case.

### Security and caching

- The list is `user-scoped`; create and revoke are writes, so they are never cached.
- These routes use the cookie session only: a request with only a Bearer header answers `401`. `OriginGuard` applies to the writes as usual.
- The create response is the only place the raw secret appears. Labels and tokens are not logged.
- No Navi configuration change is expected, since `user-scoped` routes are never warmed. The `cache` agent confirms it.

### Testing

- Backend specs follow the existing owner-scoped pattern: roles, cross-owner `404`, admin gets no bypass, validation errors and revoke idempotency.
- A log-capture test shows that creating a token never logs the secret.
- The new controller is added to the known controllers of the route coverage specs, which must pass for it.

### Documentation

- Add `docs/agents/backend/routes/api-tokens.md` and link it from `docs/agents/backend/routes.md`. The fold issue (#8) later merges the hub content into it.
- Update the hub (`api.md`) with the mounting and validation decisions, and the owner context doc with the flat-collection decorator.
