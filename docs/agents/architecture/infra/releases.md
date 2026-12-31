# Infra — Releases

Part of [Architecture — Infra](../infra.md): the release image and the standalone release. The
version tag itself is cut by `scripts/release.sh` (see [Release](../../release.md)).

## Release image

`darthjee/vega:<v>` is the production backend image, built from
`dockerfiles/production_vega/Dockerfile`; `<v>` is the git release tag. It is published for the
[standalone distribution](../../standalone.md). Render still builds the same Dockerfile from the
deploy branch.

- The entrypoint runs `yarn migration:run` and then `exec node dist/main.js` with `set -e`, so a
  failed migration stops the boot with a non-zero exit.
- It listens on `PORT`, default `8080`, as user `node`.
- With `STAGE=production` the demo-user migrations are skipped.
- It is a multi-arch image (`linux/amd64`, `linux/arm64`). The base image publishes each
  architecture under its own tag, so the release passes `BASE_VERSION=<b>` for amd64 and
  `<b>-arm64` for arm64, `<b>` being the `production_vega-base` line of the root `version` file.
  Release builds never use `latest` as the base.
- `dockerfiles/production_vega/Dockerfile.dockerignore` keeps env files out of the image.

It is the exception to the rule that the leaf images (`vega`, `production_vega` and the local
`dev_vega`) are not published. `make standalone-smoke` builds a local image under the same name,
`darthjee/vega:<v>`, and pushes nothing.

## Standalone release

Three tag-only jobs on a `machine` executor publish the standalone distribution. No existing job
requires them, so a failure never blocks the deploy. Shared helpers are in `bin/lib/release.sh`.

| Job | Script | Requires | Does |
|-----|--------|----------|------|
| `release-vega` | `bin/release_vega.sh` | the test and check jobs gating `build-and-release`, `release-production_vega-base(-arm64)` | Builds each architecture from its own base tag, pushes by digest, joins them into `darthjee/vega:<v>` and records the digest |
| `release-standalone` | `bin/release_standalone.sh` | `release-vega`, `release-vite_vega-base(-arm64)`, `standalone_tests`, `standalone_tests_bash32` | Pushes `darthjee/vega-standalone:<v>` and `<v>-offline`, smoke-tests them by digest, moves the floating tags and records both digests |
| `release-standalone-assets` | `bin/release_standalone_assets.sh` | `release-standalone`, `release` | Publishes the GitHub release assets; runs last |

Digests pass between the jobs in `release/`, through the CircleCI workspace, and are never
committed.

### Order

1. Fail unless the tag is `x.y.z` and equals the `backend/package.json` version and the stamps of
   `standalone/bin/vega` and `install.sh` (`scripts/bump_version.sh` writes all three).
2. Push `darthjee/vega:<v>`.
3. Push `darthjee/vega-standalone:<v>`, save the offline tarballs, then push `<v>-offline`.
4. Run the [smoke test](#smoke-test) on both pushed amd64 digests.
5. Only then move `latest` (both images) and `latest-offline`, and only when the tag is the
   highest `x.y.z` git tag, so re-running an old release never moves them back.
6. Publish the assets.

### Smoke test

`standalone/scripts/smoke_test.sh` runs in the release job and locally with
`make standalone-smoke`. The online image gets the static checks only; the offline image is also
booted with `--privileged`. The checks are:

- `/health.json` through Tent, with `"app":"vega"` and the expected version, and `/`;
- a registration and a login over `http://127.0.0.1`, requested from inside the container, with a
  cookie lacking `Secure` (the script sets `VEGA_COOKIE_SECURE=loopback` itself);
- no demo user;
- a restart keeping the volume, with the registered user still there;
- no env file or secret baked into the image, and `/vault/.env` holding only the image
  references;
- for the offline image, `COMPOSE_UP_ARGS` with `--pull never` and a start on a Docker network
  with no external access.

CI smoke-tests amd64. arm64 is checked by hand with `make standalone-smoke` on an arm64 host,
which builds the images there and tests that local build, not the published one.

### Published assets

On the GitHub release of the tag (created if missing), uploaded with `--clobber`:

| Asset | Content |
|-------|---------|
| `vega` | The client, stamped with the digests of both standalone images |
| `install.sh` | The installer |
| `config.example` | The settings example |
| `SHA256SUMS` | Checksums of the three files, with bare file names |

- A missing or malformed digest fails the job: an unstamped client is never published. The client
  in the repository stays unstamped and runs by tag.
- A missing release is created as not latest. It is marked latest only after the upload
  succeeds, and only when its tag is the highest one, so `releases/latest/download` moves once the
  assets are there and never moves back. A release made by `scripts/release.sh` starts as not
  latest too.
- `gh` is installed from a release tarball pinned by version and checksum in
  `.circleci/config.yml`.

### Repeated releases

A release tag is never overwritten. Before each push the script inspects the version tag: if it
exists, it skips the build and records the existing digest. Only a "not found" answer leads to a
push; any other error fails the job. Re-running a release for the same tag therefore completes a
half-finished one, yields the same digests and publishes the same assets, so released clients
keep working. A broken published image is fixed with a new version.

### CI variables

| Variable | Needed for |
|----------|------------|
| `DOCKER_HUB_USERNAME`, `DOCKER_HUB_PASSWORD` | Pushing `darthjee/vega` and `darthjee/vega-standalone` (the account needs write access to both) |
| `GITHUB_TOKEN` | Publishing the assets (`contents: write` on the repository) |

Without the Docker Hub credentials, all three jobs say that publishing is skipped and succeed,
before any build or push, and the release is never marked latest. With them, a missing
`GITHUB_TOKEN` fails the assets job. Before a release, both Docker Hub repositories must exist.

## Required tests

Bats tests in `bin/test/` cover the three release scripts, with stubbed `docker`, `git`, `gh` and
`curl`:

- missing Docker Hub credentials skip with exit `0` and no build or push;
- a version mismatch fails before any push;
- an existing version tag is not pushed again and its digest is reused; an inspect error fails;
- floating tags move only after a passing smoke test and only for the highest version;
- assets: stamped digests, checksums matching the stamped client; a missing digest or token fails.

`docker-compose run --rm circleci config validate` passes, and no existing job depends on a
standalone job.

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
