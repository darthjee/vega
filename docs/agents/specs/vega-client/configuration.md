# Token authentication and configuration

## Settings

| Setting | Source | Required | Notes |
| --- | --- | --- | --- |
| Token | `VEGA_API_TOKEN` | yes | No other source |
| Server URL | `--base-url`, else `VEGA_BASE_URL` | yes | No default |

There is no configuration file, and the client writes nothing to disk.

## Token

- Every API request carries `Authorization: Bearer <token>`. The client never sends or stores
  cookies and never falls back to a session login.
- The token is read only from `VEGA_API_TOKEN`. It is never accepted as a command line argument,
  never persisted, and never printed, including in diagnostics, error messages and stack traces.
- Text received from the server is redacted before it is printed: any occurrence of the token is
  replaced.
- A value holding whitespace or control characters is a configuration error. The client does not
  otherwise validate the token format: the server decides whether it is valid.
- The client is used with one token per run. Working with several channels means setting a
  different token for each run.

## Server URL

- The value is an absolute `http` or `https` URL, optionally with a path prefix, which is kept in
  front of every API path. A trailing `/` is ignored.
- A URL with user information, a query string or a fragment is a configuration error.
- `--base-url` wins over `VEGA_BASE_URL`. It exists for local and testing deployments.
- A plain `http` URL whose host is not loopback sends the token unencrypted: the client prints a
  warning on stderr and continues.
- Redirects are never followed, so the token is not forwarded to another address. A `3xx` answer is
  an invalid response (see [operations.md](operations.md#exit-codes)).

## Missing or invalid configuration

A missing or empty setting, or one breaking a rule above, exits `2` before any request. The message
names the setting and never its value when it is the token.

```text
vega-client: VEGA_API_TOKEN is not set
```

## Required tests

- The header is sent as specified and no cookie is sent.
- Missing, empty and malformed settings exit `2` without sending a request.
- `--base-url` wins over `VEGA_BASE_URL`, and a path prefix is kept.
- The token appears in no output, including when the server echoes it in an error.
- A redirect is not followed.
- A non-loopback `http` URL prints the warning.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
- Token security: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/api-tokens.md
