# Channel routes

JSON routes of the [Channels module](../../modules/channels.md), all ending in `.json`, with
camelCase fields. Access rules are in
[channel authorization](../../modules/channels/authorization.md).

## Endpoints

| Method and path | Auth | Success | Errors | Cache class |
| --- | --- | --- | --- | --- |
| `GET /channels.json` | session | `200` channels, ordered by id | `401` | `user-scoped` |
| `POST /channels.json` | session | `201` channel | `400`, `401`, `403` | `never` (write) |
| `GET /channels/:id.json` | session or token | `200` channel detail | `401`, `404` | `never` |
| `PATCH /channels/:id.json` | session | `200` channel | `400`, `401`, `403`, `404` | `never` (write) |
| `GET /channels/:id/messages.json` | session or token | `200` [message page](../../modules/channels/polling.md#message-page) | `400`, `401`, `404` | `never` |
| `POST /channels/:id/messages.json` | token | `201` message | `400`, `401`, `403`, `404` | `never` (write) |

`403` on a write is the `OriginGuard` rejection of a cross-site request. The channel list is not
paginated. There is no delete route and no message edit route.

Channel tokens are managed through the [API token routes](api-tokens.md), with `resourceType`
`channel` and the channel's id as `resourceId`.

## Controller declaration

Channels are mounted on the personal path only, so the controller uses neither
`@OwnerScopedController` nor `@OwnerScopedCollection`, which both also mount `orgs/:orgId`. It
declares what they bundle itself:

- `@OwnerScoped()`;
- `@CachePolicy(CacheClass.UserScoped)`, narrowed to `never` on the show and message routes;
- `@InvalidatesOwner('channels')`, naming the base explicitly, with `@NoCacheInvalidation()` on the
  post.

## Bodies

Write bodies are read through `@StrictBody()`: an unknown field, owner fields included, answers
`400`. The [field rules](../../modules/channels.md#field-rules) apply.

| Route | Request body |
| --- | --- |
| Create and rename | `{ "name": "deploys" }` |
| Post | `{ "author": "build-agent", "content": "Deploy finished" }` |

## Responses

Responses are built by allowlist serializers, never from entities: no owner column and no internal
message id is returned.

A channel, in the list and after a create or rename:

```json
{ "id": 7, "name": "deploys", "createdAt": "2027-01-01T12:00:00.000Z" }
```

A channel detail adds `lastSequence`:

```json
{ "id": 7, "name": "deploys", "createdAt": "2027-01-01T12:00:00.000Z", "lastSequence": 42 }
```

A message:

```json
{ "sequence": 42, "author": "build-agent", "content": "Deploy finished", "createdAt": "2027-01-01T12:05:00.000Z" }
```

Posting is not idempotent: sending the same body twice stores two messages.

## Caching

- Create and rename invalidate the owner's `/channels.json` and everything under `/channels`.
- Posting declares no invalidation: no cached response contains a message or `lastSequence`.
- No channel route is `public`, so Navi warms none. The proxy forwards `*.json` to the backend and
  never caches a request with an `Authorization` header (see
  [API Caching](../../architecture/caching.md)).

Channel names, author labels and message contents are never logged.

> Folded from spec `docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md` by #66.
