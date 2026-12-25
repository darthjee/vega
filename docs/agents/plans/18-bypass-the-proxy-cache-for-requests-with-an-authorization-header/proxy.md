# Proxy Plan: Bypass the proxy cache for requests with an Authorization header

Main plan: [plan.md](plan.md)

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:fa0a0b31239bb32fb0dc91ac0150a59fda222bcb9f0ae9ed5176eb2ee9f9d9bb`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Add the middleware, wire it and test it
Add `Tent\Middlewares\AuthorizationCacheGuardMiddleware`. Its `processRequest` calls `$request->skipCache()` when an `Authorization` header is present, and changes nothing else:

- match the header name case-insensitively;
- check presence only: any scheme, an empty value and merged duplicates (`a, b`) all count;
- never read the value further, and never log it.

Do not extend `AccessTokenCacheGuardMiddleware` (it is about the cookie) and do not touch `AccessTokenRequestHasher`: there is no per-token key. Tent's `skip_cache_header` takes a single name, already used by `X-Skip-Cache`, so configuration alone cannot do this.

Require the class in `loader.php` and add it to `prependMiddlewares` in both backend rules, next to the access-token guard and ahead of Tent's `FileCacheMiddleware`. Update the header comment of each rule. Leave header forwarding and write invalidation (`CacheCleanupMiddleware`, `X-Cache-Invalidate`) as they are.

Tests:

- a unit test for the middleware (header name casings, empty value, Bearer and Basic, absent header);
- an integration test modelled on `CallerIsolationTest`, run for both configurations with `BackendRuleLoader::configurations()` (`BackendRuleLeakTestCase` loads dev only): with and without a valid cookie, a seeded entry is not read and an empty cache is not written; the cache files stay unchanged and each request reaches the upstream;
- a case showing that the same request without the header is still cached, and one showing that a write with `Authorization` still invalidates;
- update the wiring tests for the new middleware and its order.

Relies on: [security.md](../../specs/api-tokens/security.md), [auth-guard.md](../../specs/api-tokens/auth-guard.md#transport)

### Step 2 — Document the rule
- Hub `security.md`: add the cache rule (no read, write or refresh for a request with `Authorization`; no per-token key, since a cache hit skips the backend and would outlive revocation) and its test under "Required tests".
- `per-caller-cache.md`: record that the hasher and guard were reviewed for the Bearer channel, and how it is handled.
- `caching.md` and `proxy.md`: add the bypass and the new middleware (extension list and middleware order table). Note that it covers any scheme, so a Basic-protected deployment gets no API caching.

Relies on: [security.md](../../specs/api-tokens/security.md)

## Files to Change
- `proxy/extension/lib/middlewares/AuthorizationCacheGuardMiddleware.php` — new middleware
- `proxy/extension/loader.php` — require it
- `proxy/dev_configuration/rules/backend.php`, `proxy/prod_configuration/rules/backend.php` — wire it and update comments
- `proxy/extension/tests/middlewares/AuthorizationCacheGuardMiddlewareTest.php` — new unit test
- `proxy/extension/tests/integration/backend_rule_leak/AuthorizationBypassTest.php` — new integration test
- `proxy/extension/tests/rules/backend_rule_wiring/BuiltMiddlewaresTest.php`, `HandlerConfigTest.php` — new middleware
- `docs/agents/specs/api-tokens/security.md` — cache rule and required test
- `docs/agents/architecture/security/per-caller-cache.md`, `docs/agents/architecture/caching.md`, `docs/agents/architecture/proxy.md` — document the bypass

## CI Checks
- `proxy`: `docker-compose run --rm proxy_tests` (CI job: `proxy_extension_tests`)
- `proxy`: `docker-compose run --rm proxy_lint` (CI job: `proxy_lint`)

## Notes
- `security` reviews the change read-only.
- Production Apache under CGI/FastCGI may strip `Authorization` before PHP sees it. That fails safe for the cache, but Bearer authentication would not work there: check it in the Bearer work.
- The `Host` header question is tracked in #35, not here.
