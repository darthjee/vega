# Settings and the down, logs and status commands

- Parse `~/.vega/config` line by line, never sourced: `port` (3000, 1-65535), `bind` (127.0.0.1,
  IPv4), `variant` (`online`), `runtime` (`auto`), `stop-timeout` (60). A bad line or value exits
  `1` naming file and line; an unknown key warns. Precedence: flag, file, default.
- Add `standalone/config.example` listing every key.
- Preflight: refuse when `docker` is missing or unreachable, or `vault` is missing, with a hint.
- `down`: read the config for `stop-timeout`, then `vault down`. A missing instance is not an
  error.
- `logs [-f]`: pass-through; does not read the config.
- `status`: `vault status`; when running, `vault compose ps` and the version from
  `/health.json`, using the published port and bind read with `docker inspect`, with a timeout,
  checking `"app":"vega"` and never printing the body. Missing or stopped: `vault status` only,
  exit `0`. Without `curl`, skip the probe with a warning.

Relies on: [client.md](../../../specs/standalone-distribution/client.md#settings)

## Files to Change
- `standalone/bin/vega` — config parsing and the three commands
- `standalone/config.example` — new
- `standalone/test/docker_free/client_config.bats`, `client_commands.bats` — new, including a
  check that every parsed key is in `config.example`
