# Release jobs

Part of the [standalone distribution spec](specs.md).

## Jobs

Three jobs on a `machine` executor, filtered to semver tags only (`tags_only`):

| Job | Script | Requires | Does |
| --- | --- | --- | --- |
| `release-vega` | `bin/release_vega.sh` | the test and check jobs that gate `build-and-release`, and `release-production_vega-base(-arm64)` | Builds and pushes `darthjee/vega:<v>`; records its digest. |
| `release-standalone` | `bin/release_standalone.sh` | `release-vega`, `release-vite_vega-base(-arm64)`, `standalone_tests`, `standalone_tests_bash32` | Pushes `<v>` and `<v>-offline`, smoke-tests, moves floating tags; records both digests. |
| `release-standalone-assets` | `bin/release_standalone_assets.sh` | `release-standalone` and `release` | Publishes the GitHub release assets. Runs last. |

`standalone_tests` and `standalone_tests_bash32` run the bats suite on every push and tag. No
existing job requires any new job. Digests pass between jobs through the CircleCI workspace and
are never committed.

## Order inside the release

1. Fail unless the tag equals the `backend/package.json` version and the version stamped in
   `standalone/bin/vega` and `install.sh` (`scripts/bump_version.sh` stamps both).
2. Push `darthjee/vega:<v>`.
3. Save the offline tarballs, push `darthjee/vega-standalone:<v>` and `<v>-offline`.
4. Run the [smoke test](#smoke-test) on the pushed offline digest.
5. Only then move `latest` (both images) and `latest-offline`, and only when the tag is the
   highest semver git tag, so re-running an old release never moves them back.
6. Publish the assets.

## Smoke test

`standalone/scripts/smoke_test.sh`, run in the release job and locally with
`make standalone-smoke`. It boots the image with `--privileged` and checks:

- `/health.json` through Tent, with `"app":"vega"` and the expected version, and `/`;
- a registration and a login over `http://127.0.0.1`, with a cookie lacking `Secure`;
- no demo user;
- a restart keeping the volume, with the registered user still there;
- no env file or secret baked into the image;
- for the offline image, a start on a Docker network with no external access.

CI smoke-tests amd64. The arm64 offline image is checked by hand with the same `make` target on an
arm64 host.

## Published assets

On the GitHub release of the tag (created if missing), uploaded with `--clobber`:

| Asset | Content |
| --- | --- |
| `vega` | The client, stamped with the digests of both standalone images. |
| `install.sh` | The installer. |
| `config.example` | The settings example. |
| `SHA256SUMS` | Checksums of the three files, with bare file names. |

A missing or malformed digest fails the job: an unstamped client is never published. The client
in the repository stays unstamped and then runs by tag.

The job creates a missing release as not latest. After the upload succeeds, it marks the release
latest when the tag is the highest semver git tag, including a release that already existed. So
`releases/latest/download` only moves once the assets are there, and never moves back.
Without the Docker Hub credentials the job skips and the release is never marked latest.

## Repeated releases

A release tag is never overwritten. Before each push the script inspects the version tag: if it
exists, it skips the build and records the existing digest; only a "not found" answer leads to a
push, and any other error fails the job. Re-running a release for the same tag therefore yields
the same digests and the same assets, and released clients keep working. A broken published image
is fixed with a new version.

## CI variables

| Variable | Needed for |
| --- | --- |
| `DOCKER_HUB_USERNAME`, `DOCKER_HUB_PASSWORD` | Pushing `darthjee/vega` and `darthjee/vega-standalone` (the account needs write access to both). |
| `GITHUB_TOKEN` | Publishing assets; `contents: write` on the repository. |

Without the Docker Hub credentials, all three jobs print that publishing is skipped and exit
successfully, before any build or push, so a pipeline without them is not red. With them, a
missing `GITHUB_TOKEN` fails the assets job.

## Alternatives considered

- **One job for everything**: rejected; a retry of the asset upload would rebuild images.
- **Rebuilding on a rerun**: rejected, because new digests would orphan released clients.
- **An arm64 executor smoke job plus a separate tag promotion job**: deferred; it adds two jobs to
  check what one manual run covers.
- **Failing without credentials**: rejected by the issue.

## Required tests

Bats tests for the three release scripts, with stubbed `docker`, `git`, `gh` and `curl`:

- missing Docker Hub credentials skip with exit `0` and no build or push;
- version mismatch fails before any push;
- an existing version tag is not pushed again and its digest is reused; an inspect error fails;
- floating tags move only after a passing smoke test and only for the highest version;
- assets: stamped digests, checksums matching the stamped client, missing digest or token fails.

`docker-compose run --rm circleci config validate` passes, and the processed workflow shows no
existing job depending on a new one.

## Reference

- [Kerghan release jobs](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/infra/releases.md)
- [Kerghan release script](https://github.com/darthjee/kerghan/blob/main/bin/release_kerghan_standalone.sh)
  and [assets script](https://github.com/darthjee/kerghan/blob/main/bin/release_kerghan_assets.sh)
- [vega pipeline](https://github.com/darthjee/vega/blob/main/.circleci/config.yml)
