# Operations, output and errors

## Availability

No operation below is available to an API token yet:

- a backend route accepts a token only when it declares `@AllowApiToken(resourceType)`, and no
  route does. A Bearer header sent to any other route is ignored, and the request answers `401`
  for lack of a session;
- the channel API of #11 does not exist, and its spec has not been generated.

The client is not a way around this. It adds no endpoint and no other authentication path.

## Channel operations

| Operation | Provisional command | Effect | Safe to retry |
| --- | --- | --- | --- |
| Connect | `channel connect <channel-id>` | Checks that the token reaches the channel; keeps no connection open | yes |
| Post | `channel post <channel-id> --author <label> --message <text>` | Adds a message signed with a self-chosen label | no |
| Read | `channel read <channel-id> [--after <cursor>] [--limit <n>]` | Returns a bounded page of messages after a cursor | yes |

The command syntax is provisional. Their API contracts (method, path, request, response, validation,
cursor and pagination) belong to the chat spec, and #69 brings them into this part by reference,
without redefining or changing them. #69 also decides whether reading offers a follow mode, which
depends on the delivery model of that spec.

For each operation, #69 must confirm before the spec is `Ready` that:

- its route declares `@AllowApiToken('channel')` (or the resource type the chat spec names);
- the handler rejects a channel other than the token's `resourceId`, so a token cannot read or
  write outside its channel;
- the route is reachable under the owner path of the token (see
  [API tokens](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md)).

The first route accepting a token also needs a rate limit decision, which belongs to #11.

## Output

- A successful command writes exactly one JSON value to stdout, followed by a newline, and nothing
  else. It is the body returned by the API. A `204` answer writes `{}`.
- Diagnostics and warnings are human-readable lines on stderr, prefixed `vega-client:`.
- A failed command writes nothing to stdout.
- The message of an API error body may be shown, redacted (see
  [configuration.md](configuration.md#token)). Response headers and raw bodies are not printed.

## Exit codes

| Code | Meaning | Causes |
| --- | --- | --- |
| `0` | Success | |
| `1` | Unexpected client error | A fault of the client itself |
| `2` | Usage or configuration error | See [cli.md](cli.md) and [configuration.md](configuration.md) |
| `3` | Authentication failed | `401`: unknown, invalid or revoked token, or a creator no longer approved |
| `4` | Not found or not allowed | `403`, `404` |
| `5` | Request rejected | Any other `4xx`, such as `400` or `429` |
| `6` | Server error | `5xx` |
| `7` | Network failure | DNS, connection or TLS failure, or timeout |
| `8` | Invalid response | `3xx`, empty or non-JSON body where JSON is expected, unexpected shape, body over the size limit |
| `130`, `143` | Interrupted | `SIGINT`, `SIGTERM` |

The server answers the same `404` for an unknown channel and for one the token cannot reach. The
client adds no message or check that tells them apart.

```text
$ vega-client channel read 7
vega-client: authentication failed (401): Invalid or expired access token
$ echo $?
3
```

## Limits and retries

- Every request attempt is bounded by `--timeout` (default 30 seconds).
- A response body is read up to 10 MiB.
- Only safe or idempotent operations are retried: at most 2 retries, after 1 and then 2 seconds, on
  a network failure, a timeout or a `502`, `503` or `504`.
- A mutation is never retried. When a post fails with exit `6`, `7` or `8`, or is interrupted, the
  message may or may not have been stored, and the diagnostic says so.
- An interrupt aborts the request in flight and any pending retry, and writes no partial output.

## Required tests

- Success writes only the JSON body to stdout; every failure writes nothing there.
- Each exit code is produced by its causes, including an invalid and a revoked token and an
  authorization failure.
- Timeouts, server errors, empty, malformed and oversized responses.
- Reads are retried within the bounds; a post is sent exactly once.
- Interrupting a request exits with the signal code.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- Channel operations: https://github.com/darthjee/vega/issues/69
- Chat epic: https://github.com/darthjee/vega/issues/11
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
- API token guard: https://github.com/darthjee/vega/blob/main/backend/src/core/api-token.guard.ts
- Token security: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/api-tokens.md
