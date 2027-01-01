# API

JSON routes, all ending in `.json`, with camelCase fields. Access rules are in
[authorization.md](authorization.md).

## Endpoints

| Method and path | Auth | Success | Errors | Cache class |
| --- | --- | --- | --- | --- |
| `GET /channels.json` | session | `200` channels, ordered by id | `401` | `user-scoped` |
| `POST /channels.json` | session | `201` channel | `400`, `401`, `403` | `never` (write) |
| `GET /channels/:id.json` | session or token | `200` channel detail | `401`, `404` | `never` |
| `PATCH /channels/:id.json` | session | `200` channel | `400`, `401`, `403`, `404` | `never` (write) |
| `GET /channels/:id/messages.json` | session or token | `200` [message page](polling.md#message-page) | `400`, `401`, `404` | `never` |
| `POST /channels/:id/messages.json` | token | `201` message | `400`, `401`, `403`, `404` | `never` (write) |

`403` on a write is the `OriginGuard` rejection of a cross-site request. The channel list is not
paginated. There is no delete route and no message edit route.

Channel tokens add no route here: they are managed through the existing
[API token routes](https://github.com/darthjee/vega/blob/main/docs/agents/backend/routes/api-tokens.md)
with `resourceType` `channel` and the channel's id as `resourceId` (see
[token scope](authorization.md#token-scope)).

## Controller declaration

Channels are mounted on the personal path only, so the controller uses neither
`@OwnerScopedController` nor `@OwnerScopedCollection`, which both also mount `orgs/:orgId`. It
declares what they bundle itself:

- `@OwnerScoped()`;
- `@CachePolicy(CacheClass.UserScoped)`, narrowed to `never` on the show and message read routes;
- `InvalidatesOwner('channels')`, naming the base explicitly.

It is added to the controllers the coverage specs walk (`KNOWN_CONTROLLERS`).

## Bodies

Write bodies are read through `@StrictBody()`: an unknown field, owner fields included, answers
`400`. The [field rules](model.md#field-rules) apply.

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

## Invalidation

- Create and rename keep the owner invalidation, which clears `/channels.json` and everything under
  `/channels`.
- Posting declares no invalidation: no cached response contains a message or `lastSequence`.

No channel route is `public`, so none is warmed by Navi. The proxy already forwards `*.json` to the
backend and never caches a request with an `Authorization` header.

## Logging

Channel names, author labels and message contents are never logged.

## Required tests

- Each route's success, status codes and exact response fields.
- Unknown body fields and invalid values answer `400`.
- Every route declares its cache class and every write its invalidation (coverage specs).
- Create and rename answer `X-Cache-Invalidate: /channels`; a post answers none.
- No channel route is reachable under `orgs/:orgId`.

## Reference

- API caching: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/caching.md
- Routing and validation: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/backend/validation-and-route-ids.md
