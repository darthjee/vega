# Create / list / revoke API

Mounted as an owner-scoped flat collection (`@OwnerScopedCollection('api-tokens')`), so it is
reachable both personally (`/api-tokens.json`) and per-organization
(`/orgs/:orgId/api-tokens.json`) —
whichever owner the caller is acting as, per
[Owner context](../../architecture/owner-context.md). This directly answers [model.md](model.md)'s
"how a token relates to the owner-context model": a token is created, listed and revoked exactly
the way any other owner-scoped record is, with the existing guard chain (404/403 order, uniform
bodies) applying unchanged — this API introduces no new authorization logic of its own.

Depends on [model.md](model.md) (the entity/scoping fields exposed below) and
[storage.md](storage.md) (confirms there is no separate "rotate"/"regenerate" action, since tokens
are static).

## Paths and roles

- Every route path ends in `.json`, as every other API route does: the proxy forwards only
  `*.json` URLs to the backend. The collection paths, `/api-tokens.json` and
  `/orgs/:orgId/api-tokens.json`, sit beside the `api-tokens` prefix rather than under it, so
  `@OwnerScopedController()` cannot serve them. Its sibling `@OwnerScopedCollection(base)` mounts
  the controller at the root and under `orgs/:orgId` (routes are `api-tokens.json` and
  `api-tokens/:id.json`) and still bundles owner scoping, the `user-scoped` cache class and owner
  invalidation, with the explicit base `api-tokens`: a write clears `/api-tokens` or
  `/orgs/<id>/api-tokens`, which also clears `<path>.json`. A plain controller declaring each
  decorator by hand was rejected, since the pieces could then drift apart.
- These routes authenticate with the cookie session only (a token cannot manage tokens): a request
  carrying only a Bearer header answers `401`. `OriginGuard` applies to the writes as usual.
- In an organization, listing needs only membership. Creating and revoking need the `admin` role:
  credential management is a structural write, not everyday data entry. The personal context
  counts as `owner`.

## Validation

The create body is taken through `@StrictBody()`, so unknown fields (owner fields included) answer
`400`. Request and response fields are camelCase, although earlier routes answer in snake_case.

| Field | Rule |
| --- | --- |
| `label` | string, trimmed, non-empty, at most 255 code points, no control characters; duplicates allowed |
| `resourceType` | string, trimmed, non-empty, at most 64 code points, no control characters; no list of allowed values |
| `resourceId` | a JSON integer from 1 to `MAX_ID` (`2147483647`); a numeric string answers `400` |

Only the shape of the resource scope is checked: no resource type exists yet, so consuming routes
check ownership and scope later.

## `POST /api-tokens.json` (and `/orgs/:orgId/api-tokens.json`) — create

Request body: `{ label: string, resourceType: string, resourceId: number }`.

Response (`201`): `{ id, token, label, resourceType, resourceId, createdAt }` — `token` is the raw
secret (see [storage.md](storage.md)'s format), present **only** in this response. No other
endpoint, including the list endpoint below, ever returns it again.

## `GET /api-tokens.json` (and `/orgs/:orgId/api-tokens.json`) — list

Response (`200`): an array of `{ id, label, resourceType, resourceId, createdAt, lastUsedAt }`.
Only tokens that are not revoked are listed: there is no `revokedAt` field, so a revoked row could
not be told apart from a live one. The list is ordered by id, ascending, with no pagination.

**Never returns the raw secret or the stored hash** — only this metadata. This is an explicit,
named requirement (per the issue body), not an incidental omission: the serializer is an allowlist
that does not include `tokenHash`, matching the allowlist-serializer convention
[owner-scoped-data.md](../../architecture/security/owner-scoped-data.md) already describes for
every other owner-scoped response.

## `DELETE /api-tokens/:id.json` (and `/orgs/:orgId/api-tokens/:id.json`) — revoke

Sets `revoked_at`, only when it is still empty (a second revoke keeps the first timestamp), and
answers `204`. Idempotent in effect (revoking an already-revoked token is not
an error distinguishable from revoking it the first time), but a token id the caller does not own,
is malformed, or does not exist, answers the uniform `404` — same as any other owner-scoped record, never a
different error that would reveal whether the id exists under a different owner.

There is no "regenerate" action: per [storage.md](storage.md), a token never rotates — replacing a
leaked credential is create-a-new-one, revoke-the-old-one as two separate calls.

## Edge cases

- **Revocation while a request is in flight.** A request that has already passed the guard's
  lookup (step 1 of [auth-guard.md](auth-guard.md#guard-behavior)) before the revoking `DELETE`
  commits is allowed to complete; there is no attempt to cancel it mid-flight. This is an explicit
  acceptance of a narrow, unavoidable race (the lookup and the rest of the request are not one
  transaction), not a gap — the very next request with that token is rejected.
- **More than one token per resource.** See [model.md](model.md#edge-cases); the list endpoint
  returns every non-revoked token of the owner, scoped resource included, so distinguishing them by `label`
  is the caller's own job.
- **The raw secret is single-use-visible.** Returned once, by create, and never again — not even
  to the owner who created it. Losing it means revoking it and creating a replacement.

## Reference

- [`@OwnerScopedCollection`](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md#decorators-and-helpers)
- [Owner-scoped data](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/owner-scoped-data.md)

## Required tests

- Create returns the raw secret once; a subsequent list from the same owner never includes it or
  the hash.
- List never returns another owner's tokens (personal vs. organization, and across organizations),
  per the existing owner-scoped guard tests' pattern.
- Revoking another owner's token id, and revoking a nonexistent id, both answer the same uniform
  `404`.
- Revoking a token twice is not an error the second time.
- A request authenticated with a token already in flight when that token is revoked completes;
  the next request with the same token is rejected.
- A member below `admin` can list an organization's tokens, but creating or revoking one answers
  `403`; an `admin` can do both.
- A revoked token no longer appears in the list.
