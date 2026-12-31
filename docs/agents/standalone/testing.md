# Standalone — Testing

Part of the [standalone distribution](../standalone.md). The containers and `make` targets that
run the bats suites are in
[Standalone tests](../architecture/infra/standalone.md#standalone-tests).

## Across parts

- Every run goes through `docker-compose` or `make`, never host tooling.
- The backend, frontend and proxy suites and linters keep passing.
- The [smoke test](../architecture/infra/releases.md#smoke-test) proves the parts work together.
  It boots only the offline image; the online image gets static checks.

## Inner stack

- A compose test (bats, `docker compose config`) checks the fixed literals, that the required
  variables fail when missing, that there are exactly three services, that no unlisted variable
  reaches `app`, that only `tent` publishes a port, that no service mounts the Docker socket, the
  restart policy and the log limits. It is not part of the bash 3.2 run.
- Every backend variable of [environment variables](../environment-variables.md) is in the
  allowlist or in an explicit exclusion list.
- Smoke test: health and `/` through Tent, registration and login, restart keeping the data.

## Images

- Every `images` entry is a `<repo>:<tag>@sha256:<64 hex>` reference, with a fixed key set and no
  `latest`, and the Vault version matches `install.sh`.
- Smoke test, both variants: `/vault/.env` holds only the three image variables, matching
  `images` (full references online, plain tags offline); no env file or secret is in the image.
- Offline: boot on a Docker network with no external access.

## Client and installer

Bats, in `standalone/test/`, with stubbed `docker`, `vault`, `curl` and `openssl`, on current bash
and bash 3.2:

- every command and the `vault` arguments it produces, including publication on `127.0.0.1` by
  default;
- first run (file modes, three secrets), second run (file untouched), env file missing with a
  volume, refused keys;
- config parsing and precedence; cookie mode and base URL for loopback, LAN, `0.0.0.0` and
  `https`;
- data version guard: lower, equal, higher, missing marker, missing volume;
- each row of the error table;
- installer: versions, overrides, missing Docker, existing `vault`, failed download.

## Security

- The default publication is on `127.0.0.1`, and a non-loopback bind warns.
- The old-engine warning appears on Linux below 28 only.
- File and directory modes; secrets never appear in client output.
- Smoke test: no env file or secret in the images or their history.
- The cookie and forwarded-host middleware tests
  (see [CSRF](../architecture/security/csrf.md#cookie-secure-and-the-host-rewrite) and
  [proxy](../architecture/proxy.md#forwarded-host)).
- A security review of pull requests that touch cookies, proxy rules or the compose stack.

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
