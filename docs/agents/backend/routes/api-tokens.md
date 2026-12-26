# Routes — API tokens

API token routes, served by `ApiTokenController` (`auth/api-token.controller.ts`, in the Auth
module), mounted twice by `@OwnerScopedCollection('api-tokens')`: at the root (personal context)
and under `/orgs/:orgId` (organization context). Business logic lives in `ApiTokenService`
(`auth/api-token.service.ts`). Design: [API tokens spec](../../specs/api-tokens/specs.md).

Every route authenticates with the cookie session only (no `@Public()`): a request carrying only a
Bearer header answers `401`, so a token cannot manage tokens. `OriginGuard` applies to the writes.
Global admins get no access to other owners' tokens. Secrets and labels are never logged.

The list is user-scoped: cached per caller by the proxy (`X-Cache-Allow` and
`Cache-Control: private, no-store`). Writes are never stored, and every successful write emits
`X-Cache-Invalidate: /api-tokens` or `/orgs/<id>/api-tokens`. See
[API Caching](../../architecture/caching.md).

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

## Bodies

`label` (at most 255 code points) and `resourceType` (at most 64) are trimmed, non-empty strings
without control characters; `resourceId` is a JSON integer from 1 to `2147483647`. Any other field
answers `400`.

The create response is the only place the secret (`vga_` and 96 hex characters) appears; only its
SHA-256 hash is stored:

```json
{ "id": 3, "token": "vga_…", "label": "agent", "resourceType": "channel", "resourceId": 7, "createdAt": "2026-12-25T12:00:00.000Z" }
```

A list item is `{ id, label, resourceType, resourceId, createdAt, lastUsedAt }`: never the secret,
its hash or the owner. A token never rotates: to replace one, create a new one and revoke the old.
