# Issue: Add Bearer authentication with API tokens

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description
An unattended agent needs to authenticate with `Authorization: Bearer <token>` instead of a browser session.

This issue implements part of the spec for #7. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where this issue records a decision the hub does not cover, update the hub in the same PR.

**Implements:** [auth-guard.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/auth-guard.md), and the logging and admin visibility notes of [security.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/security.md)

### Scope
Out of scope: any production route opting in, rate limiting (stays the hub's open question), global admin view or revoke of tokens (default stays "no"), and any proxy, frontend, cache warmer, migration or environment variable change.

### Compatibility
No behaviour change for existing routes: nothing opts in, and cookie authentication is untouched.

### Dependencies
Blocked by the proxy cache bypass and by the create, list and revoke API.

## Problem
API tokens can be created, listed and revoked, but no guard accepts them, so no route can authenticate an agent with one.

## Expected Behavior
A route that opts in authenticates a `Bearer` request by its token alone, limited to the token's owner and resource type, with no admin access.

### Acceptance criteria
- The hub's `Required tests` in `auth-guard.md` pass, plus the in-flight revocation test from `api.md` and the log-capture test from `security.md`.
- Tests cover the owner mismatch, unapproved creator, admin, cookie fallback and cache header rules above.
- The hub and the architecture docs describe the decisions added here.

## Solution
- Add `ApiTokenGuard`, parallel to `JwtGuard`, and the opt-in decorator (`@AllowApiToken(resourceType)`). It runs before `OwnerContextGuard`, with `OriginGuard` still first. `OriginGuard` itself does not change.
- No production route opts in yet; test against test-only routes. The first consumer opts its own routes in.
- On an opted-in route, a request with a Bearer header is authenticated by the token alone, with no fallback to the cookie.
- Authenticate as the token's `created_by_user_id`, reading `findRole()` on every request for organization tokens. A token stops working when its creator leaves the organization.
- A token works only under its own owner: a personal token on any `/orgs/:orgId` path, or an organization token on a personal path or another organization's path, gets the uniform `404`.
- A creator who is not `approved` gets `401`, whether or not user approval is enabled.
- A token never grants admin access, whatever the creator's `isAdmin` flag says.
- Token-authenticated responses send `X-Skip-Cache` and no `X-Cache-Allow`.
- Attach the token's `(resource_type, resource_id)` scope to the request, and update `last_used_at` on success.
- Never log the `Authorization` header.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

Agents: `backend`, with a read-only review by `security`.

### Design decisions

#### Guard chain and placement

- Global order: `OriginGuard` → `ApiTokenGuard` → `JwtGuard` → `OwnerContextGuard` → `AdminGuard`.
- `ApiTokenGuard` sets `request.user` and `request.apiToken`; `JwtGuard` returns early when `request.apiToken` is set. Only `ApiTokenGuard` sets that property.
- The guard lives in `core/`, beside `JwtGuard`, and reads tokens through a new port (`API_TOKEN_LOOKUP`) implemented by the Auth module, because `core/` never imports `auth/`. The hub's mention of `backend/src/auth/` is updated.
- `request.user` is `{ sub, username, isAdmin: false }`. `AccessTokenPayload.sid` becomes optional (only `JwtGuard` reads it).

#### Opt-in

- `@AllowApiToken(resourceType)` takes the resource type the route addresses. A token of another type gets the uniform `404`, so a handler that compares only ids cannot accept a token for a different kind of resource. The handler still checks `resourceId`. This goes beyond the hub, which is updated.
- The scope is read with `@CurrentApiToken()` (`undefined` on cookie requests).
- A coverage spec fails when `@AllowApiToken` is on a route that is not `@OwnerScoped()`, or is `@Public()` or `@AdminOnly()`. Each of those would break the owner match or the no-admin rule.

#### Request handling

| Request on an opted-in route | Result |
| --- | --- |
| No `Authorization`, or a non-`Bearer` scheme (e.g. `Basic`) | Cookie path, unchanged |
| `Bearer` scheme (case-insensitive), empty or malformed value included | Token only, no cookie fallback |
| Unknown or revoked token, missing or non-`approved` creator | `401` `Invalid or expired access token` |
| Valid token, wrong owner (including a malformed `:orgId`) or wrong resource type | Uniform `404` |
| Organization token, creator no longer a member | Uniform `404` (from `OwnerContextGuard`) |
| Organization token, creator's role below `@MinOrgRole` | Uniform `403` |

- Routes that do not opt in ignore the `Bearer` header entirely.
- The approval rule matches the session gate, which requires `approved` whatever `VEGA_USER_APPROVAL_REQUIRED` says (the flag only sets the status of new registrations). Otherwise a denied user's token would keep working with the flag off.
- `ApiTokenGuard` does not call `findRole()` itself: `OwnerContextGuard` already does, on every request.
- `last_used_at` is written on every request the `ApiTokenGuard` accepts, with no throttling. A later `404`/`403` from `OwnerContextGuard` does not undo it.

#### Cache headers

- `CachePolicyInterceptor` treats a request with `request.apiToken` as the `never` class (`X-Skip-Cache`, `Cache-Control: no-store`, no `X-Cache-Allow`). Write invalidation is unchanged.
- Guard rejections carry no cache headers, as today; they are not `2xx`, so the proxy never stores them.

### Testing
- End-to-end specs over test-only controllers (personal and organization), wired with the real global guard chain, covering every row of the table above.
- Also: admin creator on an admin-only rule, cache headers on token reads and writes, `last_used_at`, in-flight revocation, and log capture for successful and failed attempts.
- Update the guard order spec and add the opt-in coverage spec with fixtures proving it flags violations.

### Security notes
- No dummy-hash comparison, as the hub decides.
- The raw token is only hashed; it is never passed to a query or a log call. The access log already records only method, path and status.
- The handler's `resourceId` check cannot be enforced structurally: add it to the security review checklist.
