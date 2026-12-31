# Infra — Standalone distribution

Part of [Architecture — Infra](../infra.md): the tests and images of the
[standalone distribution](../../standalone.md).

## Standalone release

The release jobs, their order, the published assets and the CI variables are in
[Releases](releases.md#standalone-release).

## Standalone tests

The bats suites under `standalone/test/` and `bin/test/` run in containers, locally and in the
`standalone_tests` and `standalone_tests_bash32` CI jobs:

| Make target | Compose service | Runs |
|-------------|-----------------|------|
| `make standalone-tests` | `standalone_tests` | `bats -r standalone/test bin/test` (all tests) on the bats image |
| `make standalone-tests-bash32` | `standalone_tests_bash32` | `bats standalone/test/docker_free bin/test` on bash 3.2 |

- Both services build `dockerfiles/standalone_tests/Dockerfile` (targets `test` and `bash32`).
  The base images come from the `bats`, `docker` and `bash` keys of the root `images` pin file,
  passed with `docker-compose --env-file images`; a bump is an edit of that file only. Both targets
  install `git` and `jq` (`apk add`) at build time, for the tests of `scripts/release.sh`; nothing
  else is downloaded: `test` copies the Docker CLI and Compose plugin from the Docker CLI
  image, `bash32` copies `/opt/bats` from the bats image.
- The repository is mounted read-only at `/code`, with no network and no Docker socket; the
  compose test only needs `docker compose config`.
- The services are in the `standalone` profile, so a bare `docker-compose up` or `build` skips
  them. Run them through the Make targets: without `--env-file images` the build arguments are
  empty and a build fails.
- The CI jobs create empty `.env` and `.env.prod` files first, since `docker-compose.yml`
  references them.

## Standalone images

`dockerfiles/standalone/Dockerfile` (BuildKit) builds the standalone distribution on
`darthjee/vault`, with the repository root as the context, narrowed to an allowlist by
`dockerfiles/standalone/Dockerfile.dockerignore`:

| Target | Content |
|--------|---------|
| `standalone` | The online image: `/vault` with the inner compose stack of `standalone/vault/`, the production Tent rules, the extension runtime files, the frontend build and `/vault/.env` (`VEGA_IMAGE`, `MYSQL_IMAGE`, `TENT_IMAGE`) |
| `standalone-offline` | `standalone` plus `/vault/images/{vega,mysql,tent}.tar` from the `tarballs` build context, plain tags in `/vault/.env` and `COMPOSE_UP_ARGS="--pull never"` |

Every pin comes in as a build argument without a default: the external images from the root
`images` file, `VITE_BASE_VERSION` from the root `version` file (`-arm64` suffix on an arm64
build host) and `VEGA_IMAGE` from the caller.

`bin/build_standalone.sh` (bash 3.2) builds, for the Docker host's architecture, `darthjee/vega:<v>`
from the production Dockerfile and then `darthjee/dev_vega-standalone:<v>` and `<v>-offline`,
`<v>` being the version of `backend/package.json`. `bin/lib/platform_image.sh` saves the one
platform of `mysql` and `tent` out of the pinned index. The script pushes nothing;
`bin/release_standalone.sh` reuses its functions to publish (see [Releases](releases.md#standalone-release)).

`make standalone-smoke` runs that script and then `standalone/scripts/smoke_test.sh`: static
checks on the online image, static and boot checks (`--privileged`) on the offline image.

