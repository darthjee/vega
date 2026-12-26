# Security notes

Cross-references rather than repeats: the timing-safe-comparison analysis is in
[auth-guard.md](auth-guard.md#security-timing-safe-comparison) and the scoping/owner-role analysis
is in [model.md](model.md#scoping-model).

## Rate limiting

**Decision: API token requests are not rate-limited.** The first route that opts in with
`@AllowApiToken()` must decide a limit before shipping.

Why none now:

- No route opts in, so no request can be authenticated by a token. There is no traffic to limit and
  nothing to size a limit against.
- An invalid token costs one SHA-256 and one indexed lookup. Throttling that alone would not stop a
  flood: the same client can call any other endpoint.
- A leaked token is limited to one resource and one owner, never has admin access, and can be
  revoked. `lastUsedAt` shows whether it is in use.
- The realistic damage (for example message spam) depends on what the opted-in route does, so its
  limit belongs with that route's design.

Direction for that decision. These are defaults to start from, not existing behavior and not
commitments:

- **Where:** the backend, after `ApiTokenGuard`. The proxy has no rate-limiting mechanism, and in
  production the backend is reachable directly, so a proxy limit could be bypassed.
- **Key:** the token id. Not the client IP: it can be shared by every client in the standalone
  distribution, and `X-Forwarded-For` is only as trustworthy as the proxy chain in front of the
  backend.
- **Scope:** opted-in routes, writes first. Cookie sessions are unaffected.
- **Limit:** 60 writes per minute per token, configurable through an environment variable,
  answering `429` with `Retry-After`.
- **Counter storage:** in memory, per backend instance, unless several instances are run by then. A
  database write per request is not justified.
- **Invalid tokens:** no separate throttle. A flood of them is a general edge concern, not specific
  to tokens.

Rejected alternatives:

- **Per-token limit now:** it would guard no route and could not be exercised end to end.
- **Limit at the proxy:** it could be bypassed, as said under "Where".
- **IP-based throttle on failed token attempts:** guessing is not a threat, and shared client IPs
  would let one bad caller block others.
- **Never limit:** a route that accepts writes from unattended agents changes the picture.

## Global admin visibility

**Open question, named explicitly, with a stated default.** Whether a global admin (`User.isAdmin`)
can view or revoke another user's or organization's tokens (e.g. for incident response, to kill a
leaked token the owner cannot be reached to revoke) is not decided by this spec. The default this
spec takes, absent a later decision to the contrary, is **no**: [owner-scoped-data.md](../../architecture/security/owner-scoped-data.md)
states there is no `isAdmin` bypass anywhere in the existing owner path, and this API
([api.md](api.md)) introduces no new authorization logic of its own — it inherits that same
guarantee by construction, not by a separate check this spec would have to get right. A dedicated
admin-visibility/incident-response path, if ever wanted, needs its own explicit design and its own
security review before it exists, exactly as the issue's Scope anticipates; this spec does not
pre-empt that review by building a bypass now.

## Logging

The `vga_` prefix ([storage.md](storage.md#token-format)) makes a leaked token recognizable in
logs, error reports and a secret-scanning rule — but the mechanism must still never log the raw
secret itself: the create response is the only place it appears, and request logging must treat
the `Authorization` header the same way it already must treat a session cookie (redacted, not
printed verbatim). This is an implementation-time requirement that follows directly from
introducing a new bearer-style credential, not a new general logging policy.

## Proxy cache

A request with an `Authorization` header gets no cache read, write or refresh at the proxy. There is
deliberately no per-token cache key: a cache hit skips the backend, so a cached entry would outlive
the token's revocation. Only the header's presence counts, whatever its scheme or value
(`AuthorizationCacheGuardMiddleware`, see [API Caching](../../architecture/caching.md)). Write
invalidation is not affected.

## Precedent considered (Kerghan)

A comparable system, Kerghan, was checked for precedent before this spec was drafted and found not
reusable as-is: its tokens are all-or-nothing per user, with no per-resource scoping, and its
authentication is cookie-only with no Bearer-token support — it is itself flagged, in its own
codebase, as needing a dedicated security review before adding Bearer support. This spec is
designed fresh against Vega's own owner-context mechanism; it is informed by Kerghan's shape (what
not to repeat — blanket account access, no scoping) but does not copy its design, and Kerghan's own
unreviewed state is not treated as a precedent to lean on.

## Reference

- [Owner-scoped data](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/owner-scoped-data.md)
- [Owner context](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md)

## Required tests

- No test can observe the raw token value in application logs for a successful or failed
  authentication attempt (a log-capture test asserting the `Authorization` header value never
  appears verbatim).
- No route exposes another owner's tokens to a global admin absent a future, separately-reviewed
  feature; the existing owner-scoped guard test suite's "admin gets no bypass" cases extend
  unchanged to this entity, once that suite is extended to cover it.
- A request with an `Authorization` header, with or without a valid session cookie, neither reads a
  seeded proxy cache entry nor writes one, and each such request reaches the backend; a write
  carrying it still invalidates. Checked against both the dev and prod proxy rules.
