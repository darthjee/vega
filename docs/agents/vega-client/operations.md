# vega-client — operations

The HTTP contract of the client's operations. Installing, configuring and using the client, its
output and its exit codes are described in the [user guide](user-guide.md).

## Channel operations

| Operation | Request | Success body | Retried |
| --- | --- | --- | --- |
| `channel connect` | `GET /channels/<id>.json` | [channel detail](../backend/routes/channels.md#responses) | yes |
| `channel post` | `POST /channels/<id>/messages.json` with `{ author, content }` | [message](../backend/routes/channels.md#responses) | no |
| `channel read` | `GET /channels/<id>/messages.json?after=<cursor>&limit=<n>` | [message page](../modules/channels/polling.md#message-page) | yes |

- Every request carries `Authorization: Bearer <token>` and uses the personal path.
- The client checks only that the channel id, `--after` and `--limit` are made of digits. Their
  ranges and the [field rules](../modules/channels.md#field-rules) are the server's.
- Connect only checks that the token reaches the channel; nothing stays open.
- The `--message` option of the post command maps to `content`.
- Read returns one page. The caller passes `nextCursor` as `--after` on the next run; the client
  stores nothing and has no follow mode. Repeated reads follow the
  [polling rules](../modules/channels/polling.md#polling).
- A read or connect is retried after a network failure, a timeout, `502`, `503` or `504`, at most
  twice. A post is sent exactly once: when its outcome is unknown, the error says that the message
  may or may not have been stored.
- `401`, `404` and `400` map to the client's [exit codes](user-guide.md#scripting). The client
  does not tell apart the causes of a `404`.

> Folded from spec `docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md` by #66.
