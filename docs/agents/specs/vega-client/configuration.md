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

### Setting the token

Typing the value in an `export` command leaves it in the shell history. Reading it without echo
does not:

```bash
read -rs VEGA_API_TOKEN && export VEGA_API_TOKEN
```

An exported variable is inherited by every child process of the shell. Run `unset VEGA_API_TOKEN`
when the token is no longer needed there.

No option, file or stdin input accepts the token.

## Server URL

- The value is an absolute `http` or `https` URL, optionally with a path prefix, which is kept in
  front of every API path. A trailing `/` is ignored.
- A URL with user information, a query string or a fragment is a configuration error.
- `--base-url` wins over `VEGA_BASE_URL`. It exists for local and testing deployments.
- A plain `http` URL whose host is not loopback sends the token unencrypted: the client prints a
  warning on stderr and continues. The loopback hosts are `localhost`, `127.0.0.0/8` and `::1`.
- Redirects are never followed, so the token is not forwarded to another address. A `3xx` answer is
  an invalid response (see [operations.md](operations.md#exit-codes)).

## TLS and proxies

- TLS certificates are always verified, and no option skips the verification.
- Verification stays on even when `NODE_TLS_REJECT_UNAUTHORIZED=0` is set in the environment.
- A private certificate authority is added through Node's own `NODE_EXTRA_CA_CERTS`.
- HTTP proxy environment variables, such as `HTTP_PROXY` and `HTTPS_PROXY`, are not supported in
  the first release.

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
- A non-loopback `http` URL prints the warning; `localhost`, an address in `127.0.0.0/8` and `::1`
  do not.
- An untrusted certificate fails the request, also with `NODE_TLS_REJECT_UNAUTHORIZED=0` set.
- A certificate signed by an authority given in `NODE_EXTRA_CA_CERTS` is accepted.
- Requests do not go through a proxy named by an HTTP proxy environment variable.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
- Token security: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/api-tokens.md
