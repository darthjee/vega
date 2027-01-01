# Testing

## Rules

- Tests run with Jest, as in the backend, through `docker-compose`.
- HTTP behavior is tested against a mocked server started by the tests.
- No test needs a live vega server, a live token or any other secret. Tokens in tests are made-up
  values.
- The existing API and the standalone `vega` command are not changed, so their suites stay as they
  are.

## Required tests

| Area | Covered |
| --- | --- |
| Command parsing | Commands, options, option placement and value forms, repeated options, usage errors, help and version |
| Configuration | Missing and invalid settings, precedence, token secrecy, redirects, loopback hosts |
| Transport | TLS verification and its environment overrides, proxy variables ignored |
| Output | JSON on stdout, diagnostics on stderr, exit codes |
| HTTP | Requests sent, success and error answers, timeouts, retries, size limit, interruption |
| Authentication | Invalid and revoked token, authorization failure, no cookie |
| End to end | Each documented operation, running the built executable against the mocked server |
| Package | Build on packing, tarball contents, install, version, upgrade and removal of the packed tarball |

The isolation of a token to its channel is enforced by the server and verified by backend tests of
the chat feature; the client tests verify that it reports the refusal without revealing whether the
channel exists.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- Auth testing: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/testing.md
