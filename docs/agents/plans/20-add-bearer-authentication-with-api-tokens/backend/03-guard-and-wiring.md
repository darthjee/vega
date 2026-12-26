# Guard, wiring and cache headers

`ApiTokenGuard`, in this order:

1. Route without `@AllowApiToken` → pass, ignoring the header.
2. `Authorization` absent or not the `Bearer` scheme (case-insensitive) → pass to the cookie path. `Bearer` with an empty or malformed value still counts as Bearer.
3. `authenticate()` returns `null` → `401` `Invalid or expired access token`.
4. Owner match against `request.params.orgId`: a personal token requires no `orgId`; an organization token requires `parseOrgId(orgId)` to equal its organization. Otherwise the uniform `404` (`ownerNotFound()`).
5. Token resource type differs from the route's → the same `404`.
6. Set `request.user = { sub, username, isAdmin: false }` and `request.apiToken`, then `markUsed()`.

Membership and role stay with `OwnerContextGuard`. `JwtGuard` returns early when `request.apiToken` is set. Register the guard between `OriginGuard` and `JwtGuard`. `CachePolicyInterceptor` uses the `never` class when `request.apiToken` is set.

Relies on: [auth-guard.md](../../../specs/api-tokens/auth-guard.md#guard-behavior)

## Files to Change
- `backend/src/core/api-token.guard.ts` — new guard
- `backend/src/core/jwt.guard.ts` — early return
- `backend/src/core/cache-policy.interceptor.ts` — `never` class for token requests
- `backend/src/app.module.ts` — guard order and its doc comment
- `backend/tests/core/api-token.guard.spec.ts` — unit spec
- `backend/tests/core/jwt.guard.spec.ts`, `backend/tests/core/cache-policy.interceptor.spec.ts` — new cases
- `backend/tests/core/app.module.spec.ts` — new guard order
