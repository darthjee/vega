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

A new guard, `ApiTokenGuard`, parallel to the existing `JwtGuard` (`backend/src/auth/`) rather than
folded into it. A route opts in explicitly (e.g. `@AllowApiToken()`) to accept a Bearer token in
addition to the normal cookie/JWT session; routes that do not opt in only ever authenticate the
existing cookie way.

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
2. Resolves the row's owner (`owner_user_id` or `owner_organization_id`) into the same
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
