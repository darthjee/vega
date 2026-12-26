# Authentication guard

## Transport

`Authorization: Bearer <token>`, where `<token>` is the raw secret from
[storage.md](storage.md). This is the HTTP-standard scheme for a bearer credential, so it works
unmodified with ordinary HTTP client libraries an unattended agent would already use, with no
custom header to document or remember.

**Alternatives considered:** a custom header (e.g. `X-Api-Token: <token>`) was considered, to keep
Bearer-the-scheme free for a future OAuth-style token if Vega ever adds one. Rejected: Vega has no
such plan today, and a custom header has no standard meaning an HTTP client or a human reading a
request would recognize on sight, for no present benefit.

## Guard behavior

A new guard, `ApiTokenGuard` (`backend/src/core/api-token.guard.ts`), parallel to the existing
`JwtGuard` rather than folded into it. It reads tokens through the `API_TOKEN_LOOKUP` port, which
the Auth module implements, because `core/` never imports `auth/`. A route opts in explicitly with
`@AllowApiToken(resourceType)` to accept a Bearer token in addition to the normal cookie/JWT
session; routes that do not opt in only ever authenticate the existing cookie way and ignore a
Bearer header. The handler reads the token's scope with `@CurrentApiToken()` (`undefined` on cookie
requests).

The global guard order is `OriginGuard` -> `ApiTokenGuard` -> `JwtGuard` -> `OwnerContextGuard` ->
`AdminGuard`. `ApiTokenGuard` sets `request.user` and `request.apiToken`, and `JwtGuard` passes a
request that carries `request.apiToken`.

The opt-in is valid only on an `@OwnerScoped()` route that is neither `@Public()` nor
`@AdminOnly()`; a coverage spec enforces it.

**Alternatives considered:** a single global guard that tries Bearer first and falls back to the
cookie/JWT path, applied everywhere `JwtGuard` is, was considered. Rejected: an API token is
intentionally narrower than a login session (one resource, not the whole account), so letting it
authenticate into *any* owner-scoped route by default would silently widen every existing route's
trust boundary to "was this handler written to also check the token's resource scope?" — a
question most routes, written only against a full login session, never had to answer. Requiring
explicit opt-in keeps that question scoped to the routes a human deliberately reviewed for it.

On a valid Bearer token, the guard:

1. Hashes the presented secret and looks it up by exact match (see [storage.md](storage.md)).
   No row, or a row with `revoked_at` set → `401`, identical to a missing/invalid cookie session.
2. Resolves the row's owner (`user_id` or `organization_id`) into the same
   `OwnerContext`/`request.user` shape the cookie/JWT path already produces, so downstream code
   (`OwnerContextGuard`, `@CurrentOwner()`, handlers) needs no special-casing for "was this request
   authenticated by a token." For an organization-owned token this still re-reads the caller's
   current role through `findRole()`, exactly as a live login would — see
   [model.md](model.md#scoping-model).
3. Attaches the token's granted scope (`resource_type`, `resource_id`) to the request, separately
   from the owner context, for the route handler to check against the resource it is actually
   addressing. The guard does not and cannot know, in general, which resource a given route
   addresses — that check is the handler's own, the same way any owner-scoped handler already
   checks that the record it loaded belongs to the resolved owner.
4. Updates `last_used_at` on the row.

## Request handling

On an opted-in route:

| Request | Result |
| --- | --- |
| No `Authorization`, or a non-`Bearer` scheme (e.g. `Basic`) | Cookie path, unchanged |
| `Bearer` scheme (case-insensitive), empty or malformed value included | Token only, no cookie fallback |
| Unknown or revoked token, missing or non-`approved` creator | `401` `Invalid or expired access token` |
| Valid token, wrong owner (including a malformed `:orgId`) or wrong resource type | Uniform `404` |
| Organization token, creator no longer a member | Uniform `404` (from `OwnerContextGuard`) |
| Organization token, creator's role below `@MinOrgRole` | Uniform `403` |

- The request is authenticated as the token's `created_by_user_id`, with
  `request.user = { sub, username, isAdmin: false }`: a token never grants admin access.
- A token works only under its own owner: a personal token only on personal paths, an organization
  token only on its organization's paths.
- The creator must be `approved`, whether or not `VEGA_USER_APPROVAL_REQUIRED` is enabled (the flag
  only sets the status of new registrations), as for a session.
- The resource type passed to `@AllowApiToken()` must match the token's, so a handler comparing only
  ids cannot accept a token for another kind of resource. The handler still checks `resourceId`.
- `findRole()` is called by `OwnerContextGuard`, not by `ApiTokenGuard`.
- `last_used_at` is written on every request `ApiTokenGuard` accepts, without throttling; a later
  `404` or `403` from `OwnerContextGuard` does not undo it.

## Cache headers

A token-authenticated request is always treated as the `never` cache class (`X-Skip-Cache`,
`Cache-Control: no-store`, no `X-Cache-Allow`), whatever the route declares. Write invalidation is
unchanged. Guard rejections carry no cache headers.

## Security: timing-safe comparison

Resolved, not an open question — this is a correctness requirement, not a product trade-off.

The lookup is an exact-match equality on an indexed SHA-256 hash, not a slow, intentionally-costly
comparison like `bcrypt.compare`. `compareOrDummy()`'s dummy-hash fallback
(`backend/src/core/dummy-digest.ts`) exists to defend a *different* timing side-channel: whether a
*username* exists, observable because a found row runs a slow bcrypt comparison and a missing one
would otherwise skip it entirely. That channel does not exist here: a presented API token is not a
username being enumerated, there is no secondary slow comparison step after the hash lookup finds a
row, and `RefreshToken`/`PasswordResetToken` — the two existing `HashedTokenBase` consumers — do not
use a dummy-fallback pattern for the same reason. An indexed equality lookup on a uniformly-
distributed hash gives an attacker no exploitable timing signal to enumerate valid tokens with, so
no dummy-hash fallback is needed here.

## Reference

- [`JwtGuard` and the auth module](https://github.com/darthjee/vega/tree/main/backend/src/auth)
- [`dummy-digest.ts`](https://github.com/darthjee/vega/blob/main/backend/src/core/dummy-digest.ts)
- [Owner context](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md)

## Required tests

- A route without `@AllowApiToken()` rejects a Bearer header exactly as it would with no
  `Authorization` header at all — the opt-in is structural, not advisory.
- A valid, unrevoked token resolves to the correct owner context and attaches the correct
  `(resource_type, resource_id)` scope; a revoked token, and a token hashing to no row, both answer
  `401`.
- `last_used_at` advances on a successful authentication and not on a rejected one.
- An organization-owned token whose membership role was lowered (or removed) since the token was
  issued is checked against the **current** role on the next request, not a role frozen at
  creation.
