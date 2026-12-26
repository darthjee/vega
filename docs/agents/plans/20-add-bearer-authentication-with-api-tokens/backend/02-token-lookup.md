# Token lookup in Auth

Implement the port in a new `ApiTokenAuthService` over the `ApiToken` and `User` repositories, bind it to `API_TOKEN_LOOKUP` and export it from `AuthModule`.

- Hash with `hashToken()` and match `{ tokenHash, revokedAt: IsNull() }`.
- Load the creator; return `null` when missing or not `approved`, whatever the approval flag says.
- Derive the owner from `userId` / `organizationId`. Never return `isAdmin`.
- `markUsed` updates `lastUsedAt` only.
- Two plain `findOne` calls rather than a join, so the in-memory repos of the e2e harness work.
- No dummy-hash fallback; never log the raw token or pass it to a query.

Relies on: [storage.md](../../../specs/api-tokens/storage.md#hashing), [auth-guard.md](../../../specs/api-tokens/auth-guard.md#security-timing-safe-comparison)

## Files to Change
- `backend/src/auth/api-token-auth.service.ts` — new service
- `backend/src/auth/auth.module.ts` — provider and export
- `backend/tests/auth/api-token-auth.service.spec.ts` — unit spec
