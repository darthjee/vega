# End-to-end and coverage specs

Add an `apiTokenGuard` option to the auth e2e harness (registered before `JwtGuard`) and test-only controllers: an owner-scoped one that opts in (read and writes, with `@MinOrgRole`), one route that does not opt in, and an opted-in route with `@MinOrgRole(admin)`.

Cover:
- every row of the issue's request-handling table, personal and organization;
- a non-opted-in route treats a Bearer header as absent;
- a creator who left the organization, or whose role was lowered;
- a global-admin creator gets no admin access and no cross-owner access;
- scope attached to the request; `last_used_at` advances on success only;
- `X-Skip-Cache` and no `X-Cache-Allow` on token reads and writes, while cookie requests keep their headers;
- in-flight revocation completes and the next request gets `401`;
- log capture: the raw token never appears, on success or failure.

Add a coverage spec failing when `@AllowApiToken` sits on a route that is not owner-scoped, or is `@Public()` or `@AdminOnly()`, with fixtures proving it flags each case.

Relies on: [auth-guard.md](../../../specs/api-tokens/auth-guard.md#required-tests), [api.md](../../../specs/api-tokens/api.md#required-tests), [security.md](../../../specs/api-tokens/security.md#required-tests)

## Files to Change
- `backend/tests/auth/support/build-auth-test-app.ts` — `apiTokenGuard` option
- `backend/tests/auth/api-token-guard.*.e2e-spec.ts` — new e2e specs and their support file
- `backend/tests/core/allow-api-token.coverage.spec.ts` — new coverage spec
- `backend/tests/core/support/route-discovery.ts` — expose the opt-in, public and admin-only metadata
