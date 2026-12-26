# Core contracts

Add the pieces `core/` needs, keeping it free of `auth/` imports.

- `API_TOKEN_LOOKUP` port with `authenticate(rawToken)`, returning `{ tokenId, owner: OwnerScope, resourceType, resourceId, user: { id, username } }` or `null`, and `markUsed(tokenId)`.
- `@AllowApiToken(resourceType)`: metadata holding the resource type.
- `@CurrentApiToken()`: returns `request.apiToken`, `undefined` on cookie requests.
- `request.apiToken?: { id, resourceType, resourceId }` in the Express types.
- `AccessTokenPayload.sid` becomes optional.

Relies on: [auth-guard.md](../../../specs/api-tokens/auth-guard.md#guard-behavior)

## Files to Change
- `backend/src/core/api-token-lookup.ts` — new port
- `backend/src/core/allow-api-token.decorator.ts` — new decorator
- `backend/src/core/current-api-token.decorator.ts` — new param decorator, with a unit spec
- `backend/src/core/access-token-payload.ts` — optional `sid`, documented
- `backend/src/types/express.d.ts` — `apiToken`
