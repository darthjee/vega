# Client skeleton and test harness

Create `standalone/bin/vega` (executable, bash 3.2, `set -euo pipefail`, sources nothing) with:

- the stamp lines at column 0: `VEGA_VERSION="x.y.z"` (the version of `backend/package.json`),
  `VEGA_IMAGE_DIGEST=""`, `VEGA_IMAGE_DIGEST_OFFLINE=""`;
- `error`, `warn` and `hint` on stderr with a `vega:` prefix;
- `help`, `version` and dispatch: a missing or unknown command or option exits `2`;
- `vault_cmd`, which runs `vault <command> --name vega` from `~/.vega` in a subshell;
- a final `if [ "${BASH_SOURCE[0]}" = "$0" ]; then main "$@"; fi`.

Add the harness: stubs for `docker`, `vault`, `curl`, `openssl` and `uname` in
`standalone/test/stubs/` (executable), and a setup helper in `standalone/test/helpers/` that puts
them first on `PATH` and sets a temporary `HOME`. Stubs log one argument per entry and take their
behaviour from variables. Tests read the version from the script.

Relies on: [client.md](../../../specs/standalone-distribution/client.md#commands)

## Files to Change
- `standalone/bin/vega` — new client
- `standalone/test/stubs/`, `standalone/test/helpers/` — new
- `standalone/test/docker_free/client_cli.bats` — help, version, usage errors
