# Security notes

Cross-references rather than repeats: the timing-safe-comparison analysis is in
[auth-guard.md](auth-guard.md#security-timing-safe-comparison) and the scoping/owner-role analysis
is in [model.md](model.md#scoping-model).

## Rate limiting

**Open question, carried forward.** Whether and how token usage should be rate-limited is not
decided here — Vega has no existing per-request rate-limiting mechanism to extend or diverge from,
and introducing one is a larger decision than this spec's scope. Left for an implementation issue
or a follow-up spec to resolve explicitly before (or shortly after) this ships, rather than
silently assumed to be unnecessary.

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
