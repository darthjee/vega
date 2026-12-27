# up: preflight, secrets and guard

Everything here happens before the instance is touched.

- Parse `--offline`, `-p`, `--bind`, `-f`; resolve settings.
- Refuse a `vault` older than 0.4.0 (`vault version` prints `vault x.y.z`), with an upgrade hint.
- Refuse when `vega.env` is missing and the volume `vault-vega-data` exists; refuse when
  `openssl` is missing on a first run.
- Data version guard: compare numerically with `data-version` (only when the volume exists) and
  with the tag of the running instance's image; refuse naming the version to install. A malformed
  marker is refused; a missing one is accepted.
- `~/.vega` is mode `700`, set on every `up`.
- First run: write the three secrets to `vega.env` atomically (temp file under `umask 077`,
  `chmod 600`, `mv -f`). Never rewrite an existing file. A failed generation leaves no file.
- Refuse an existing `vega.env` that lacks any of the three keys, or that holds
  `VEGA_COOKIE_SECURE`, `VEGA_IMAGE`, `TENT_IMAGE`, `MYSQL_IMAGE` or `COMPOSE_*` (also as a bare
  name). Parse as text and never print values.
- Compute the base URL and cookie mode. A non-loopback bind warns, and without an `https` URL
  explains the TLS proxy requirement. On Linux with an Engine older than 28, warn; skip when the
  version cannot be read.

Relies on: [client.md](../../../specs/standalone-distribution/client.md#secrets),
[security.md](../../../specs/standalone-distribution/security.md#network-exposure)

## Files to Change
- `standalone/bin/vega` — `up` preflight
- `standalone/test/docker_free/client_secrets.bats`, `client_guard.bats`,
  `client_exposure.bats` — new
