# Infra — Standalone distribution

Part of [Architecture — Infra](../infra.md): the release jobs, tests and images of the standalone
distribution.

## Standalone release

Three tag-only jobs publish the standalone distribution. No existing job requires them, so a
failure never blocks the deploy. Shared helpers are in `bin/lib/release.sh`.

| Job | Requires | Does |
|-----|----------|------|
| `release-vega` | the test and lint jobs gating `build-and-release`, `release-production_vega-base(-arm64)` | Builds each architecture from its own base tag (`<b>`, `<b>-arm64`), pushes by digest and joins them into `darthjee/vega:<v>` |
| `release-standalone` | `release-vega`, `release-vite_vega-base(-arm64)`, `standalone_tests`, `standalone_tests_bash32` | Pushes `darthjee/vega-standalone:<v>` and `<v>-offline`, smoke-tests them by digest, then moves `latest` (both images) and `latest-offline` |
| `release-standalone-assets` | `release-standalone`, `release` | Uploads `vega` (stamped with both image digests), `install.sh`, `config.example` and `SHA256SUMS` to the GitHub release |

- Without `DOCKER_HUB_USERNAME`/`DOCKER_HUB_PASSWORD`, each job says that publishing is skipped
  and succeeds. The tag must be `x.y.z` and equal the `backend/package.json` version and the
  stamps of `standalone/bin/vega` and `install.sh` (`scripts/bump_version.sh` writes all three).
- A version tag is never pushed again: a re-run reuses its digest, completes a half-finished
  release and publishes the same assets. Only a "not found" answer leads to a push.
- Floating tags and the latest GitHub release only follow the highest `x.y.z` git tag.
- The assets job creates a missing GitHub release as not latest and marks it latest after the
  upload, when its tag is the highest one. A release made by `scripts/release.sh` (see
  [Release](../../release.md)) starts as not latest too.
- Without the Docker Hub credentials the assets job skips, so the release is never marked latest.
- Digests pass between the jobs in `release/`, through the CircleCI workspace.
- `gh` is installed from a release tarball pinned by version and checksum in
  `.circleci/config.yml`.
- `dockerfiles/production_vega/Dockerfile.dockerignore` keeps env files out of the image.
- Before a release, `GITHUB_TOKEN` must be set and both Docker Hub repositories must exist and
  accept pushes from the CircleCI account.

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
`bin/release_standalone.sh` reuses its functions to publish (see "Standalone release").

`make standalone-smoke` runs that script and then `standalone/scripts/smoke_test.sh`: static
checks on the online image, static and boot checks (`--privileged`) on the offline image.

