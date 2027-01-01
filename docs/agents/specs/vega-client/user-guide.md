# User guide outline

The guide is written by #72, after the implementation, and shows only what was shipped.

1. **What it is**: the purpose of `vega-client` and how it differs from the standalone `vega`
   command.
2. **Install**: supported runtime, building the tarball, installation, checking the version,
   upgrade, removal.
3. **Get a token**: creating one in vega, scoped to one channel, and revoking it. The client does
   not manage tokens.
4. **Configure**: `VEGA_API_TOKEN`, `VEGA_BASE_URL`, `--base-url`, and keeping the token out of
   shell history, scripts and logs.
5. **Use**: connect, post and read, each with an example and its JSON output, and reading from a
   cursor.
6. **Scripting**: stdout and stderr, exit codes, timeouts and retries, and what to do when a post
   fails with an unknown outcome.
7. **Troubleshooting**: missing configuration, revoked token, channel not found, network and
   server errors.

## Required tests

- Every command shown in the guide is covered by an end-to-end test (see
  [testing.md](testing.md)).

## Reference

- Guide issue: https://github.com/darthjee/vega/issues/72
- API token routes: https://github.com/darthjee/vega/blob/main/docs/agents/backend/routes/api-tokens.md
