# Issue: Add the ApiToken entity and migration

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description
Vega has no API token. This adds the entity every other API token issue builds on.

This issue implements part of the spec for #7. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where this issue records a decision the hub does not cover, update the hub in the same PR.

**Implements:** [model.md](https://github.com/darthjee/vega/blob/main/docs/agents/specs/api-tokens/model.md)

## Solution

### What to do

- Add the `ApiToken` entity (`backend/src/auth/entities/api-token.entity.ts`, table `auth_api_tokens`) and register it in `AuthModule`'s `TypeOrmModule.forFeature`. It does not extend `HashedTokenBase` and has no `expires_at`.
- Add its migration (`auth-create-api-tokens`, timestamped after the latest one) with the schema below.
- Exactly one of `user_id` / `organization_id` is set; the other is `NULL`. Use the existing owner filters, never a hand-written one.
- In the same PR, update `model.md` with the decisions under "Decisions", and rename the owner columns where `auth-guard.md` mentions them.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

Agent: `backend`.

### Schema

| Column | Entity property | Type | Null |
| --- | --- | --- | --- |
| `id` | `id` | int, auto-increment PK | no |
| `token_hash` | `tokenHash` | varchar(64) | no |
| `user_id` | `userId` | int | yes |
| `organization_id` | `organizationId` | int | yes |
| `created_by_user_id` | `createdByUserId` | int | no |
| `resource_type` | `resourceType` | varchar(64) | no |
| `resource_id` | `resourceId` | int | no |
| `label` | `label` | varchar(255) | no |
| `created_at` | `createdAt` | datetime, default `CURRENT_TIMESTAMP` | no |
| `last_used_at` | `lastUsedAt` | datetime | yes |
| `revoked_at` | `revokedAt` | datetime | yes |

- Indexes: unique on `token_hash`; non-unique on `user_id` and on `organization_id`. No uniqueness across owner and resource.
- CHECK constraints, added with a raw `ALTER TABLE` as in the todo migration (TypeORM's MySQL driver ignores `Table#checks`):
  - exactly one of `user_id` / `organization_id` is set;
  - `user_id IS NULL OR user_id = created_by_user_id`.
- No physical foreign keys: the references are by convention, as in the hub and the other token tables.

### Decisions

- **Owner column names:** `user_id` / `organization_id`, replacing the hub's `owner_user_id` / `owner_organization_id`. `ownerWhere()` filters on the properties `userId` / `organizationId`, and `ownerSqlWhere()` hard-codes the columns `user_id` / `organization_id`, so these names let both apply unchanged, as the hub requires. They also follow the owner-root convention in `owner-context.md`. Rejected: keeping the `owner_` columns mapped to those properties, which would break `ownerSqlWhere()`.
- **`created_by_user_id`:** the hub requires an organization token to follow the member's current role, but records no member. This is a deliberate exception to the "there is no `created_by` column" rule in `owner-context.md`; `user_id` still means owner, never creator.
- **Personal tokens:** their creator is their owner. The second CHECK enforces it, because the guard authenticates a request as the creator.
- **Column sizes:** `resource_type` (64) and `label` (255) are the length limits the create API validates against.
- **Retention:** revoked rows are kept; `AuthCleanupService` does not prune this table. Users and organizations cannot be deleted today, so no orphan cleanup is needed.

### Scope

Out of scope: token generation, services, controllers, serializers, the create/list/revoke API, the guard and the permanent docs (the fold issue writes those).

### Compatibility and security

- Additive: one new table. No existing table or route changes.
- The migration runs in every stage, production included.
- Only the SHA-256 hash has a column; the raw secret is never stored.

### Testing

- A migration unit spec with the fake query runner, covering `up` and `down`.
- A MySQL integration spec covering: both CHECK constraints (no owner, both owners, personal creator mismatch), a duplicate `token_hash` rejected, two tokens for the same owner and resource revoked independently, and repository lookups through `ownerWhere()`, with `NULL` in the unused owner column.
- Add the migration and entity to the integration test registry (`MIGRATIONS`, `ENTITIES`), and `auth_api_tokens` to the round-trip spec's expected tables.

### Acceptance criteria

- The migration creates the table with the schema, indexes and constraints above, and reverts cleanly.
- The hub's `Required tests` in `model.md` pass.
- `model.md` describes `created_by_user_id`, the owner column names, the column sizes and the constraints.

### Dependencies

None. It can run in parallel with the proxy cache bypass.
