# Backend Plan: Add the ApiToken entity and migration

Main plan: [plan.md](plan.md)

## Context

One new table, entity and tests. No service, controller or guard (issues #19 and #20). The schema table in the issue is authoritative for names, types and nullability, including the owner columns `user_id` / `organization_id`.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:380f0f863451bdf85e56e45d884c716c1f6b6d73f130539e6d46def2a4a64041`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Entity, migration and tests

- Entity `ApiToken` in `backend/src/auth/entities/api-token.entity.ts`, `@Entity('auth_api_tokens')`, not extending `HashedTokenBase`. Properties `id`, `tokenHash`, `userId`, `organizationId`, `createdByUserId`, `resourceType`, `resourceId`, `label`, `createdAt`, `lastUsedAt`, `revokedAt`, with explicit column names and types. Index names: `idx_auth_api_tokens_token_hash` (unique), `idx_auth_api_tokens_user_id`, `idx_auth_api_tokens_organization_id`. Document it with JSDoc like the other entities.
- Register `ApiToken` in `TypeOrmModule.forFeature` in `auth.module.ts` (`autoLoadEntities` only sees registered entities).
- Migration `20261225120018-auth-create-api-tokens.ts`, class `AuthCreateApiTokens20261225120018`. Follow the todo migration: `createTable` with `idColumn()`, `createdAtColumn()` and the indexes, then raw `ALTER TABLE` for `chk_auth_api_tokens_exactly_one_owner` (`(user_id IS NULL) <> (organization_id IS NULL)`) and `chk_auth_api_tokens_personal_creator` (`user_id IS NULL OR user_id = created_by_user_id`). No foreign keys and no `skipInProduction`. `down` drops the table.
- Unit spec `backend/tests/database/auth-create-api-tokens-migration.spec.ts`, using `fake-query-runner.ts`.
- Integration spec `backend/tests/database/integration/auth-create-api-tokens.integration-spec.ts`:
  - each CHECK rejects its bad rows (no owner, both owners, personal creator mismatch);
  - a duplicate `token_hash` is rejected;
  - two tokens for the same owner and resource coexist, and revoking one leaves the other;
  - lookups through `ownerWhere()` for both owner kinds, with the unused column `NULL`;
  - an unrevoked token is found by `tokenHash`, and the table has no `expires_at` column;
  - the index names match.
- Register the migration and entity in `test-data-source.ts` (`MIGRATIONS`, `ENTITIES`), and add `auth_api_tokens` to the expected auth tables in `migrations-round-trip.integration-spec.ts`, which also proves the revert.

Relies on: [model.md](../../specs/api-tokens/model.md#entity), [model.md required tests](../../specs/api-tokens/model.md#required-tests)

### Step 2 — Update the spec

- `model.md`: rename the owner columns to `user_id` / `organization_id` (fields table, the paragraph after it, required tests); add `created_by_user_id`, the column sizes, both CHECK constraints and the retention of revoked rows.
- `auth-guard.md`: rename the owner columns in step 2 of "Guard behavior".

Relies on: [model.md](../../specs/api-tokens/model.md), [auth-guard.md](../../specs/api-tokens/auth-guard.md#guard-behavior)

## Files to Change
- `backend/src/auth/entities/api-token.entity.ts` — new entity
- `backend/src/database/migrations/20261225120018-auth-create-api-tokens.ts` — new migration
- `backend/src/auth/auth.module.ts` — register the entity
- `backend/tests/database/auth-create-api-tokens-migration.spec.ts` — new unit spec
- `backend/tests/database/integration/auth-create-api-tokens.integration-spec.ts` — new integration spec
- `backend/tests/database/integration/test-data-source.ts` — register migration and entity
- `backend/tests/database/integration/migrations-round-trip.integration-spec.ts` — expected tables
- `docs/agents/specs/api-tokens/model.md` — schema decisions
- `docs/agents/specs/api-tokens/auth-guard.md` — column names

## CI Checks
- `backend`: `docker-compose run --rm vega_tests yarn test` (CI job: `backend_tests`)
- `backend`: `docker-compose run --rm vega_tests yarn test:integration` (CI job: `backend_integration`)
- `backend`: `docker-compose run --rm vega_tests yarn lint` (CI job: `backend_checks`)

## Notes
- Permanent docs (`owned-tables.md`, `entities.md`) are left to the fold issue (#8), per the issue's scope.
- Use a later migration timestamp if another migration lands first.
