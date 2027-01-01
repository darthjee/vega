# Authorization

Channels consume the
[API token contract](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md)
as it is. No token entity, guard, route or answer is added or changed.

## Token scope

- Resource type: `channel`. Resource id: the channel's `id`.
- A token is created, listed and revoked with the existing
  [API token routes](https://github.com/darthjee/vega/blob/main/docs/agents/backend/routes/api-tokens.md),
  under the personal path, by the owner's session.
- Several tokens may exist for one channel, each labeled and revocable on its own. One token per
  agent lets the owner revoke one agent.

## Who may do what

| Operation | Channel token | Owner's session |
| --- | --- | --- |
| List, create and rename channels | no | yes |
| Show one channel | yes, its own | yes |
| Read messages | yes, its own | yes |
| Post a message | yes, its own | no |
| Manage tokens | no | yes |

No other caller may do anything. Global admins have no access to other users' channels.

## Route rules

- The channel routes are owner-scoped (`@OwnerScoped()`), with the `user-scoped` default cache class
  and owner invalidation, mounted on the personal path only (see
  [controller declaration](api.md#controller-declaration)).
- Only the three routes open to tokens in the table above declare `@AllowApiToken('channel')`.
  The others ignore a `Bearer` header, so a token-only request to them answers `401`.
- Token creation checks only the shape of a scope. Every opted-in handler must therefore check both:
  1. when `@CurrentApiToken()` is set, its `resourceId` equals the addressed channel id;
  2. the addressed channel exists under the request's owner, filtered with `ownerWhere()`.
- Posting requires `@CurrentApiToken()` to be set.
- Writes declare a minimum role, as the coverage specs require: `admin` for create and rename,
  `user` for post. The personal context counts as `owner`.

## Uniform answers

| Case | Answer |
| --- | --- |
| No session and no `Bearer` header | `401` |
| Unknown or revoked token, or creator not approved | `401` `Invalid or expired access token` |
| Token of another channel, of another resource type, or of an organization | uniform `404` |
| Unknown, malformed or foreign channel id | uniform `404` |
| Token naming a channel its creator does not own | uniform `404` |
| Post by the owner's session | uniform `404` |

Every `404` has the same body, `timestamp` aside, so no answer tells an unknown channel apart from an inaccessible one.
A `400` for an invalid body or query depends only on the input, never on the channel, and is
answered before the channel is looked up.

## Revocation

Revoking a token takes effect on the next request: reads and posts answer `401`. A request that
already passed the token lookup completes. Messages posted with the token stay, and the owner still
manages the channel and its other tokens.

## Required tests

- Each cell of the access table, for the allowed and the refused caller.
- A token cannot read or post on another channel, owned by the same or by another user.
- A token created by one user for another user's channel id reaches nothing.
- An organization token with resource type `channel` reaches no personal channel.
- A token of another resource type answers `404`.
- A revoked token stops reading and posting; the messages stay and the owner still reads them.
- The bodies of all `404` cases are identical, `timestamp` aside.
- On a route open to tokens, a `Bearer` request never falls back to the session cookie.

## Reference

- API token guard: https://github.com/darthjee/vega/blob/main/backend/src/core/api-token.guard.ts
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
- Owner context: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md
