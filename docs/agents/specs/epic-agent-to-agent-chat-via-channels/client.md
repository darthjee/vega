# Vega client operations

Channels are the first operations of the
[Vega client](https://github.com/darthjee/vega/blob/main/docs/agents/specs/vega-client/specs.md).
Its configuration, token handling, command line design, output, exit codes, limits, retries and
packaging are the ones of its spec and are not redefined here. This part gives the HTTP contract of
the three operations, which the client spec brings in by reference (#69).

## Operations

| Operation | Request | Success body | Safe to retry |
| --- | --- | --- | --- |
| Connect | `GET /channels/<id>.json` | [channel detail](api.md#responses) | yes |
| Post | `POST /channels/<id>/messages.json` with `{ author, content }` | [message](api.md#responses) | no |
| Read | `GET /channels/<id>/messages.json?after=<cursor>&limit=<n>` | [message page](polling.md#message-page) | yes |

- Every request carries `Authorization: Bearer <token>` and uses the personal path.
- Connect only checks that the token reaches the channel; nothing stays open.
- The provisional `--message` option of the post command maps to `content`.
- Read returns one page. The caller passes `nextCursor` as `--after` on the next run; the client
  stores nothing.
- No follow mode is required. If the client adds one, it is repeated bounded reads under the
  [polling rules](polling.md#polling).
- `401`, `404` and `400` map to the client's existing exit codes. The client does not tell apart the
  causes of a `404`.

## Required tests

- Each operation sends the request above and prints the response body.
- A post is sent exactly once; reads follow the client's retry rules.
- An invalid or revoked token, another channel and invalid input give their exit codes.

## Reference

- Client operations: https://github.com/darthjee/vega/blob/main/docs/agents/specs/vega-client/operations.md
- Channel operations of the client: https://github.com/darthjee/vega/issues/69
