**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Context

Standalone images and the client must be released together, after the image has passed its smoke test. The release is three CircleCI jobs filtered to semver tags. Each step must stop before any push if the tag and the version files disagree, and floating tags move only after the smoke test passes and only for the highest semver tag. No existing job may depend on the new jobs.

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [releases.md](docs/agents/specs/standalone-distribution/releases.md)

## What to do

### Scripts and jobs

- Add `bin/release_vega.sh`, `bin/release_standalone.sh` and `bin/release_standalone_assets.sh`, with shared helpers in `bin/lib/` (credential skip, tag checks, inspect-or-push, digest read and write).
- Add the `release-vega`, `release-standalone` and `release-standalone-assets` jobs to `.circleci/config.yml`: `machine` executor, `tags_only` filter, requirements as in the jobs table of the spec.
- Publish `darthjee/vega` to Docker Hub, and update the `Makefile` comment and the infra docs that say nothing publishes it.
- Reuse the functions of `bin/build_standalone.sh` (`read_entry`, `base_version`, `save_tarballs`) by sourcing it, refactoring only what a `buildx` push needs. `make standalone-smoke` keeps working.

### Version stamping

- `scripts/bump_version.sh` also rewrites `VEGA_VERSION="x.y.z"` in `standalone/bin/vega` and `standalone/install.sh` (column 0 only, so the `requested_version` override is untouched).
- Make its `sed` calls portable (no `sed -i ''`), keeping file modes, so it can be tested in the Linux test containers.
- Add a test that the stamped versions equal the `backend/package.json` version.

### Order inside the release

1. Without Docker Hub credentials, each of the three jobs prints that publishing is skipped and exits `0` before any build. The other checks run only with credentials.
2. Fail before any push unless the tag is `x.y.z` and equals the `backend/package.json` version and the stamps in `standalone/bin/vega` and `install.sh`.
3. `release-vega`: push `darthjee/vega:<v>` and record its digest.
4. `release-standalone`: push `darthjee/vega-standalone:<v>` and `<v>-offline`.
5. Smoke-test the pushed offline image by digest (`SMOKE_VERSION=<v>`), plus the static checks on the online one.
6. Only for the highest semver tag, move `darthjee/vega:latest`, `vega-standalone:latest` and `latest-offline` (`docker buildx imagetools create` from the recorded digests).
7. `release-standalone-assets`: publish the assets.

### Multi-arch builds

- `production_vega-base` and `vite_vega-base` are published as separate single-arch tags (`0.1.0` and `0.1.0-arm64`). A single `buildx --platform linux/amd64,linux/arm64` with one `BASE_VERSION` would put an amd64 base in the arm64 image, so it must not be used for `darthjee/vega`.
- `release_vega.sh` builds each architecture with its own `BASE_VERSION`, pushes it by digest (no per-arch tags), and joins both into `darthjee/vega:<v>` with `docker buildx imagetools create`.
- The standalone images use one multi-platform `buildx` build each: the frontend stage runs on the build platform (amd64 `VITE_BASE_VERSION`) and `vault` is multi-arch. The `tarballs` context holds `amd64/` and `arm64/`, saved from the pinned `mysql` and `tent` digests and from `darthjee/vega:<v>@<digest>`.
- Use the `binfmt` and `buildkit` pins of the `images` file for QEMU and the `docker-container` builder. Disable provenance attestations. Raise `no_output_timeout` on the emulated build steps.

### Repeated releases

- Before each push, inspect the version tag (after `docker login`). If it exists, skip the build and reuse its digest. Only a "not found" answer leads to a push; any other error fails the job.
- Each tag is checked on its own, so a half-finished release (online pushed, offline missing) completes on re-run.
- The smoke test and the highest-tag check also run on a re-run.

### Highest tag

- Run `git fetch --tags` first (a failure fails the job), keep only `x.y.z` tags and compare them numerically, field by field.

### Digests between jobs

- Digests go through the CircleCI workspace in `release/`, which is added to `.gitignore`. A skipped job still persists a marker file, so the workspace step does not fail.
- A missing or malformed digest fails the consuming job.

### Assets

- Publish `vega` (stamped with both standalone digests), `install.sh`, `config.example` and `SHA256SUMS` (bare file names, computed over the stamped client), uploaded with `--clobber`. Stamp a copy, never the file in the repository, and fail if a stamp line is absent or left empty.
- `gh` is not assumed to be on the executor: install a pinned release tarball, verified by checksum (as Kerghan does).
- A missing `GITHUB_TOKEN` fails the job.
- Create the GitHub release only if missing, with `--verify-tag`, and with `--latest=false` unless the tag is the highest one. Otherwise re-running an old tag could point `releases/latest/download/install.sh` at it. An existing release keeps its flags and notes.

### Local build context

- Add `dockerfiles/production_vega/Dockerfile.dockerignore` excluding env files (`**/.env*`), so a developer's `backend/.env` cannot end up in a locally built `darthjee/vega`. Check that the image still builds; Render builds from a git checkout, where `.env` is ignored, so it is unaffected.

### Tests

Bats tests in `bin/test/` (already run by `standalone_tests` and `standalone_tests_bash32`, so the scripts stay bash 3.2 compatible), with stubbed `docker`, `git`, `gh` and `curl`:

- missing Docker Hub credentials skip with exit `0` and no build or push;
- a tag or version mismatch fails before any push;
- each architecture of `darthjee/vega` is built with its own base version;
- an existing version tag is not pushed again and its digest is reused; an inspect error fails;
- floating tags move only after a passing smoke test and only for the highest version;
- assets: stamped digests, checksums matching the stamped client, missing digest or token fails, `--latest=false` for a lower tag;
- `bump_version.sh` stamps both files.

### Manual prerequisite (maintainer)

- Set `GITHUB_TOKEN` (`contents: write`) in CircleCI.
- Create the `darthjee/vega` and `darthjee/vega-standalone` repositories on Docker Hub (neither exists publicly today) and confirm the account can push to both.

## Out of scope

- An arm64 smoke job (checked by hand with `make standalone-smoke`).
- Protection against two release pipelines running at once.
- Folding the spec into the permanent docs (#16).

## Acceptance criteria

- The bats tests for the three release scripts and the stamping pass.
- `docker-compose run --rm circleci config validate` passes, and no existing job depends on a new one.
- Both architectures of `darthjee/vega` and of both standalone images contain binaries of that architecture.
- A release for a tag that is not the highest version moves no floating tag and does not become the latest GitHub release.
- A re-run of an existing tag pushes no version tag and publishes the same assets.

## Dependencies

Blocked by #30 and #31 (both closed).
