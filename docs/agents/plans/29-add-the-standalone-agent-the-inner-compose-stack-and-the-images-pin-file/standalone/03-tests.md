# Add the tests
`compose.bats` runs `docker compose config` with a controlled environment (dummy image
references and secrets, no `.env` from the working tree) and checks:

- the fixed literals on `app`;
- each required variable, including the MySQL root password, fails when missing;
- an unlisted variable set in the environment does not reach `app`, and an optional one reaches
  it only when set;
- only `tent` publishes a port, no service mounts a Docker socket;
- every service has the log limits.

`docker_free/images.bats`: every `images` entry matches `<repo>:<tag>@sha256:<64 hex>` and
the expected keys are present. The Vault-version-equals-`install.sh` check is not part of this
issue (there is no `install.sh` yet).

`docker_free/environment.bats`: every variable in the table of section
"1. Backend application runtime" of `docs/agents/environment-variables.md` is either listed
in the `app` environment or in an explicit exclusion list (`VEGA_MYSQL_HOST_PORT`,
`VEGA_TEST_MYSQL_*` spelled out, `VEGA_DEMO_PASSWORD`). Parse with bash 3.2 and POSIX
tools (the images have busybox): no associative arrays, `mapfile` or GNU-only flags. Fail if
the parser finds no variables, so it cannot pass vacuously.
Relies on: [Required tests](../../../specs/standalone-distribution/inner-stack.md#required-tests)

## Files to Change
- `standalone/test/compose.bats` — new
- `standalone/test/docker_free/images.bats` — new
- `standalone/test/docker_free/environment.bats` — new
