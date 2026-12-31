# Security — API tokens

Security properties of [API tokens](../../modules/auth/api-tokens.md). Scoping, hashing and the
guard's answers are described there.

## Rate limiting

API token requests are not rate-limited. The first route that opts in with `@AllowApiToken()` must
decide a limit before shipping.

No route opts in yet, so no request can be authenticated by a token and there is no traffic to
size a limit against. An invalid token costs one SHA-256 and one indexed lookup, and a leaked one
is limited to one resource and one owner, never has admin access and can be revoked.

Defaults to start that decision from (not existing behavior, not commitments):

- **Where:** the backend, after `ApiTokenGuard`. The proxy has no rate limiting, and the backend is
  reachable directly in production.
- **Key:** the token id, not the client IP, which can be shared and is only as trustworthy as the
  proxy chain.
- **Scope:** opted-in routes, writes first. Cookie sessions are unaffected.
- **Limit:** 60 writes per minute per token, configurable through an environment variable,
  answering `429` with `Retry-After`.
- **Counter storage:** in memory, per backend instance, unless several instances are run.
- **Invalid tokens:** no separate throttle.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Global admin visibility

A global admin (`User.isAdmin`) cannot view or revoke another user's or organization's tokens:
there is no `isAdmin` bypass in the [owner path](owner-scoped-data.md). An incident-response path
for admins needs its own design and security review before it exists.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Logging

The raw secret is never logged. It appears only in the create response. Request headers are never
logged: the request log holds only the method, the path without query, the status and the request
id. Any change to request logging must keep the `Authorization` header out, like a session cookie.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Proxy cache

A request with an `Authorization` header gets no cache read, write or refresh at the proxy,
whatever its scheme or value (`AuthorizationCacheGuardMiddleware`, see
[API Caching](../caching.md)). There is deliberately no per-token cache key: a cache hit skips the
backend, so an entry would outlive the token's revocation. Write invalidation is not affected.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.
