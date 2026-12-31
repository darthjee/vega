# Auth — API tokens

A general, resource-scoped API token mechanism, so an unattended agent can call vega's API
without the user's login session, limited to a single resource rather than the whole account.

Related pages: [routes](../../backend/routes/api-tokens.md) (create, list and revoke),
[management UI](api-tokens/frontend.md) and
[security](../../architecture/security/api-tokens.md).

## Entity

`ApiToken` is stored in `auth_api_tokens`. It does not extend `HashedTokenBase`, which requires a
single `userId`: a token's owner is a user or an organization, as for any other owner-scoped
record (see [Owner context](../../architecture/owner-context.md)).

| Column | Type | Notes |
| --- | --- | --- |
| `id` | PK, auto-increment | |
| `token_hash` | varchar(64), unique index | SHA-256 hex digest of the secret |
| `user_id` | nullable int, indexed | set when the owner is a user |
| `organization_id` | nullable int, indexed | set when the owner is an organization |
| `created_by_user_id` | int | the user who created the token |
| `resource_type` | varchar(64) | kind of resource the token is scoped to (e.g. `channel`) |
| `resource_id` | int | the one resource instance the token grants access to |
| `label` | varchar(255) | set at creation, shown in the list |
| `created_at` | datetime | |
| `last_used_at` | nullable datetime | updated on authentication |
| `revoked_at` | nullable datetime | set once, on revocation; never cleared |

- Exactly one of `user_id` / `organization_id` is set, so the shared `ownerWhere()` /
  `ownerSqlWhere()` filters apply unchanged.
- `created_by_user_id` is a deliberate exception to the "no `created_by` column" rule of the owner
  context: an organization token follows its creator's current role, and the guard authenticates
  every request as the creator. `user_id` still means owner. A personal token's creator is its
  owner.
- Two CHECK constraints, added with a raw `ALTER TABLE` (TypeORM's MySQL driver ignores
  `Table#checks`), enforce this: `chk_auth_api_tokens_exactly_one_owner` and
  `chk_auth_api_tokens_personal_creator`.
- There are no physical foreign keys, as in the other token tables.
- Revoked rows are kept: `AuthCleanupService` does not prune this table.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Scoping

A token grants access to one resource, named by `(resource_type, resource_id)`, never to a whole
account or resource type. The handler of an opted-in route checks the resource it addresses against
that scope.

A token grants identity (who it authenticates as, and which resource it is limited to), never a
frozen authorization snapshot. For an organization token the creator's role is read again on every
request, so a lowered role or a removed membership takes effect at once.

Several tokens may exist for the same owner and resource, each labeled and revocable on its own.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Format and storage

- The secret is `vga_` followed by 96 hex characters (`randomBytes(48)`). The prefix makes a
  leaked token recognizable in logs and secret-scanning rules.
- Only its SHA-256 hash is stored, through the shared `hashToken()` helper
  (`backend/src/core/token-hash.ts`). The secret appears only in the create response.
- A presented token is hashed and looked up by exact match on the unique index, so revocation
  takes effect immediately and the lookup cost stays an index lookup however many tokens exist.
- Tokens are static and do not expire: there is no `expires_at` column and no rotation, since an
  unattended agent has no login flow to receive a replacement. Revocation is the only lifecycle
  change and `token_hash` never changes. Replacing a token means creating a new one and revoking
  the old one.
- The lookup needs no dummy-hash fallback for timing safety: an indexed equality match on a
  uniformly distributed hash gives no signal to enumerate valid tokens with.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Authentication guard

A token is presented as `Authorization: Bearer <token>`. `ApiTokenGuard`
(`backend/src/core/api-token.guard.ts`) runs beside `JwtGuard` in the
[global guard chain](../../architecture/backend/guards.md#api-token-guard) and reads tokens through
the `API_TOKEN_LOOKUP` port, which the Auth module implements, because `core/` never imports
`auth/`.

A route opts in with `@AllowApiToken(resourceType)`; every other route ignores a Bearer header and
authenticates by the cookie session only. The opt-in is valid only on an `@OwnerScoped()` route
that is neither `@Public()` nor `@AdminOnly()`, which a coverage spec enforces. The handler reads
the scope with `@CurrentApiToken()` (`undefined` on cookie requests).

| Request on an opted-in route | Result |
| --- | --- |
| No `Authorization`, or a non-`Bearer` scheme | Cookie path, unchanged |
| `Bearer` scheme (case-insensitive), empty or malformed value included | Token only, no cookie fallback |
| Unknown or revoked token, missing or non-`approved` creator | `401` `Invalid or expired access token` |
| Valid token, wrong owner (including a malformed `:orgId`) or wrong resource type | Uniform `404` |
| Organization token, creator no longer a member | Uniform `404` (from `OwnerContextGuard`) |
| Organization token, creator's role below `@MinOrgRole` | Uniform `403` |

- The request is authenticated as the creator, with
  `request.user = { sub, username, isAdmin: false }`: a token never grants admin access.
- A token works only under its own owner: a personal token on personal paths, an organization
  token on its organization's paths.
- The creator must be `approved`, whether or not `VEGA_USER_APPROVAL_REQUIRED` is enabled.
- `last_used_at` is written on every request the guard accepts, without throttling; a later `404`
  or `403` does not undo it.
- A token-authenticated request is always in the `never` cache class, whatever the route declares
  (see [API Caching](../../architecture/caching.md)).

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.
