# Routes — API tokens

[API token](../../modules/auth/api-tokens.md) routes, served by `ApiTokenController`
(`auth/api-token.controller.ts`, in the Auth module), mounted twice by
`@OwnerScopedCollection('api-tokens')`: at the root (personal context) and under `/orgs/:orgId`
(organization context). Business logic lives in `ApiTokenService` (`auth/api-token.service.ts`).

Every route authenticates with the cookie session only (no `@Public()`): a request carrying only a
Bearer header answers `401`, so a token cannot manage tokens. `OriginGuard` applies to the writes.
Global admins get no access to other owners' tokens. Secrets and labels are never logged.

The list is user-scoped: cached per caller by the proxy (`X-Cache-Allow` and
`Cache-Control: private, no-store`). Writes are never stored, and every successful write emits
`X-Cache-Invalidate: /api-tokens` or `/orgs/<id>/api-tokens`, which also clears `<path>.json`. See
[API Caching](../../architecture/caching.md).

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Endpoints

The paths below are the personal ones; each also exists under `/orgs/:orgId`.

| Method & path | Min role | Body | Success | Errors |
|---|---|---|---|---|
| `GET /api-tokens.json` | any member | - | `200` tokens that are not revoked, ordered by id | `401`, `404` |
| `POST /api-tokens.json` | `admin` | `CreateApiTokenDto` `{ label, resourceType, resourceId }` | `201` token with its secret | `400`, `401`, `403`, `404` |
| `DELETE /api-tokens/:id.json` | `admin` | - | `204`, also when already revoked | `401`, `403`, `404` |

`404` is the uniform owner-scoped body (unknown, malformed, foreign or wrong-context ids, non-member
or malformed `:orgId`, global admins included); `403` is the uniform role body, or the `OriginGuard`
rejection of a cross-site write. The personal context counts as `owner`.

The list has no pagination. Revoking sets `revoked_at` only when it is empty, so a second revoke
keeps the first timestamp. A request that already passed the token lookup when the revoke commits
completes; the next one is rejected.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Bodies

The create body is read through `@StrictBody()`, so unknown fields (owner fields included) answer
`400`. Request and response fields are camelCase.

| Field | Rule |
| --- | --- |
| `label` | string, trimmed, non-empty, at most 255 code points, no control characters; duplicates allowed |
| `resourceType` | string, trimmed, non-empty, at most 64 code points, no control characters; no list of allowed values |
| `resourceId` | a JSON integer from 1 to `2147483647`; a numeric string answers `400` |

Only the shape of the resource scope is checked here: a route that accepts a token checks ownership
and scope.

The create response is the only place the secret (`vga_` and 96 hex characters) appears; only its
SHA-256 hash is stored:

```json
{ "id": 3, "token": "vga_…", "label": "agent", "resourceType": "channel", "resourceId": 7, "createdAt": "2026-12-25T12:00:00.000Z" }
```

A list item is `{ id, label, resourceType, resourceId, createdAt, lastUsedAt }`, built by an
allowlist serializer: never the secret, its hash or the owner. A token never rotates: to replace
one, create a new one and revoke the old.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.
