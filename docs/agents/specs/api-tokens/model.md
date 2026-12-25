# Token entity & scoping model

## Entity

A new entity, `ApiToken`, owning its own table `auth_api_tokens`. It does **not** extend
`HashedTokenBase` (`backend/src/auth/entities/hashed-token.base.ts`): that base hard-codes a single
required `userId` column, but an API token's owner is the same `{ user } | { organization }` union
every other owner-scoped record uses (`docs/agents/architecture/owner-context.md`'s `OwnerScope`),
and its access is additionally tied to one resource, a field the base has no room for.

**Alternatives considered:** extending `HashedTokenBase` and adding a nullable `organizationId`
column alongside the existing required `userId` was rejected — it would force `userId` itself to
become nullable, breaking the non-null invariant `RefreshToken` and `PasswordResetToken` currently
rely on, for the sake of a base class only `ApiToken` would use differently from every other
subclass.

Fields:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | PK, auto-increment | |
| `token_hash` | varchar(64), unique index | SHA-256 hex digest via `hashToken()` (`backend/src/core/token-hash.ts`) — see [storage.md](storage.md) |
| `user_id` | nullable int, indexed, FK-by-convention into `auth_users` | set when the owner is a user; always the owner, never the creator |
| `organization_id` | nullable int, indexed, FK-by-convention into `auth_organizations` | set when the owner is an organization |
| `created_by_user_id` | int, FK-by-convention into `auth_users` | the user who created the token |
| `resource_type` | varchar(64) | the kind of resource the token is scoped to (e.g. `channel`); kept generic so mechanisms other than chat can reuse this entity |
| `resource_id` | integer | the one resource instance the token grants access to |
| `label` | varchar(255) | human-readable, set by the owner at creation, shown in the list endpoint |
| `created_at` | datetime | |
| `last_used_at` | nullable datetime | updated on successful authentication (see [auth-guard.md](auth-guard.md)) |
| `revoked_at` | nullable datetime | set once, on revocation; never cleared |

Exactly one of `user_id` / `organization_id` is set, mirroring `ownerWhere()` /
`ownerSqlWhere()`'s existing two-column constraint — the same filters apply here unchanged, so the
entity never writes its own owner filter. The column names are the ones those filters (and the
owner-root convention in `owner-context.md`) expect; `owner_`-prefixed columns mapped to the
`userId` / `organizationId` properties were rejected, since `ownerSqlWhere()` hard-codes `user_id` /
`organization_id`.

**Creator.** An organization token follows its member's current role, so the row records that member
in `created_by_user_id`. This is a deliberate exception to `owner-context.md`'s "there is no
`created_by` column" rule; `user_id` still means owner. A personal token's creator is its owner,
because the guard authenticates a request as the creator.

**Column sizes.** `resource_type` (64) and `label` (255) are the length limits the create API
validates against.

**Constraints.** Two CHECK constraints, added with a raw `ALTER TABLE` (TypeORM's MySQL driver
ignores `Table#checks`):

- `chk_auth_api_tokens_exactly_one_owner`: `(user_id IS NULL) <> (organization_id IS NULL)`;
- `chk_auth_api_tokens_personal_creator`: `user_id IS NULL OR user_id = created_by_user_id`.

There are no physical foreign keys: the references are by convention, as in the other token tables.

**Retention.** Revoked rows are kept; `AuthCleanupService` does not prune this table. Users and
organizations cannot be deleted today, so no orphan cleanup is needed.

## Scoping model

A token grants access to **one resource**, named by `(resource_type, resource_id)`, never to a
whole account or a whole resource type. This is the mechanism's central constraint (#5: "not
blanket account access") and it is structural, not a convention a caller could bypass: the guard
(see [auth-guard.md](auth-guard.md)) only ever resolves a token to that one resource, and the
route handler that accepts a token-authenticated request must check the resource being addressed
against it — the token never substitutes for the handler's own resource lookup.

**Relation to the owner-context model.** A token's owner is a user or an organization, exactly
like any other owner-scoped record, and it is stored as such. But a token does **not** freeze the
owner's role at creation time: verifying a token re-derives the caller's access through the
existing owner-context mechanism on every request — for an organization-owned token, through
`findRole()` — rather than caching a role on the token row. A token whose owning organization
membership has since changed (the member's role was lowered, or they left the organization)
therefore loses exactly the access a live login session from that same owner would lose, with no
separate bookkeeping to keep in sync. A token grants *identity* (who it authenticates as, and
which one resource it is limited to); it never grants a frozen *authorization* snapshot.

## Edge cases

- **Token expiry:** tokens do **not** expire by default. `expires_at` is deliberately **not** a
  column on this entity (unlike `HashedTokenBase`'s required `expiresAt`) — see
  [storage.md](storage.md) for why a long-lived, non-expiring credential is the right default for
  this entity's use case. A token is valid until explicitly revoked (`revoked_at` set).
- **More than one token per resource:** allowed, and expected — an owner may hand separate tokens
  to separate agents against the same resource, each independently labeled and revocable. There is
  no uniqueness constraint across `(owner, resource_type, resource_id)`.

## Reference

- [Owner context](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md)
- [`HashedTokenBase`](https://github.com/darthjee/vega/blob/main/backend/src/auth/entities/hashed-token.base.ts)
- [`RefreshToken`](https://github.com/darthjee/vega/blob/main/backend/src/auth/entities/refresh-token.entity.ts)

## Required tests

- A token row persists with exactly one of `user_id` / `organization_id` set; the
  entity/migration should make the other `NULL`, never `0` or omitted.
- A row with no owner, with both owners, or with a personal owner other than
  `created_by_user_id` is rejected.
- Two tokens may coexist for the same `(owner, resource_type, resource_id)` pair, each revocable
  independently of the other.
- A token has no `expires_at` column to violate; a long-lived unrevoked token stays valid
  indefinitely in a lookup test that does not advance any clock.
