# vega-client — token authentication and configuration

The rules of the client's settings. How to set them, with examples, is in the
[user guide](user-guide.md#configure).

## Settings

| Setting | Source | Required | Notes |
| --- | --- | --- | --- |
| Token | `VEGA_API_TOKEN` | yes | No other source |
| Server URL | `--base-url`, else `VEGA_BASE_URL` | yes | No default |

There is no configuration file, and the client writes nothing to disk.

## Token

- Every API request carries `Authorization: Bearer <token>`. The client never sends or stores
  cookies and never falls back to a session login.
- The token is read only from `VEGA_API_TOKEN`. It is never accepted as an argument, an option, a
  file or standard input, never persisted and never printed, diagnostics included.
- Text received from the server is redacted before it is printed: any occurrence of the token is
  replaced.
- A value holding whitespace or control characters is a configuration error. The token format is
  not validated otherwise: the server decides whether it is valid.
- One run uses one token.

## Server URL

- The value is an absolute `http` or `https` URL, optionally with a path prefix, which is kept in
  front of every API path. A trailing `/` is ignored.
- A URL with user information, a query string or a fragment is a configuration error.
- `--base-url` wins over `VEGA_BASE_URL`; when it is given, even empty, the variable is not used.
- A plain `http` URL whose host is not loopback (`localhost`, `127.0.0.0/8` or `::1`) sends the
  token unencrypted: the client prints a warning on stderr and continues.
- Redirects are never followed, so the token is not forwarded to another address. A `3xx` answer
  is an invalid response.

## TLS and proxies

- TLS certificates are always verified, no option skips the verification, and it stays on with
  `NODE_TLS_REJECT_UNAUTHORIZED=0` set in the environment.
- A private certificate authority is added through Node's own `NODE_EXTRA_CA_CERTS`.
- HTTP proxy environment variables, such as `HTTP_PROXY` and `HTTPS_PROXY`, are not supported.

## Missing or invalid configuration

A missing or empty setting, or one breaking a rule above, exits `2` before any request. The
message names the setting and never its value.

> Folded from spec `docs/agents/specs/vega-client/specs.md` by #71.
