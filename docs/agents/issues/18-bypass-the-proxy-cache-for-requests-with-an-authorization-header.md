# Issue: Bypass the proxy cache for requests with an Authorization header

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description
This issue implements part of the spec for #7. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where this issue records a decision the hub does not cover, update the hub in the same PR.

**Implements:** [security.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/security.md)

Agents: `proxy`, with a read-only review by `security`.

## Problem
The proxy keys cached responses on the `access_token` cookie only. A Bearer request with no cookie would use the shared, query-only key, so one token's response could be served to anyone. `docs/agents/architecture/security/per-caller-cache.md` requires reviewing the hasher and the guard before any new authentication channel.

## Expected Behavior
- The proxy neither reads nor writes (nor refreshes) the cache for any request carrying an `Authorization` header, in both the dev and prod configurations.
- The check is based on the header being present: the name is matched case-insensitively, and any scheme or an empty value counts.
- Writes carrying the header still invalidate the cache as today.
- Caching of requests without the header is unchanged.
- The current forwarding of request headers to the backend is not changed.

## Solution
- Call `$request->skipCache()` from a proxy middleware on the backend rule. Tent has no built-in option for this. Whether to use a new class or extend `AccessTokenCacheGuardMiddleware` is left to the plan (a new class is preferred).
- Do not key the cache per token: a cache hit skips the backend, so a revoked token would keep reading its cached entries.
- No purge of existing cache entries is needed.
- Add the cache rule and its required test to the hub's `security.md`, and update `docs/agents/architecture/security/per-caller-cache.md`, `docs/agents/architecture/caching.md` and `docs/agents/architecture/proxy.md`.
- The rest of `security.md` is applied elsewhere: log redaction and the no-admin-bypass rule belong to the API and authentication issues. Rate limiting is not part of this work.

## Acceptance Criteria
- A proxy test shows that a request with `Authorization` never reads or writes the cache, with and without a cookie, in both configurations.
- Caching of requests without that header is unchanged.

## Dependencies
None. It must be merged before Bearer authentication.
