# Infra Plan: Add the CI release jobs and published assets, with version stamping

Main plan: [plan.md](plan.md)

## Overview
Only `infra` has work. The smoke test already accepts `SMOKE_VERSION` and a digest reference, so `standalone/` does not change.

## Context
`standalone/bin/vega` and `install.sh` already carry the stamp lines, and `bin/build_standalone.sh` is written to be sourced. The `production_vega-base` and `vite_vega-base` tags are single-arch (`<b>` and `<b>-arm64`). Only git tag and GitHub release `0.0.1` exist, and neither `darthjee/vega` nor `darthjee/vega-standalone` exists publicly on Docker Hub.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:f6ce35a4d142cbfb68c84de91e39340c5e81de772d2fc5870697c4258b2ca4a8`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Stamp the versions](infra/01-version-stamping.md)
- [02 — Shared release helpers](infra/02-release-helpers.md)
- [03 — Release darthjee/vega](infra/03-release-vega.md)
- [04 — Release the standalone images](infra/04-release-standalone.md)
- [05 — Publish the assets](infra/05-release-assets.md)
- [06 — CircleCI jobs, ignore file and docs](infra/06-circleci-and-docs.md)

## CI Checks
- `bin/`, `scripts/`: `make standalone-tests` (CI job: `standalone_tests`)
- `bin/`: `make standalone-tests-bash32` (CI job: `standalone_tests_bash32`)
- `.circleci/`: `docker-compose run --rm circleci config validate`

## Notes
- Test containers have no `jq` and use BusyBox tools: read digests with `--format` and `sed`, and keep the code bash 3.2 compatible.
- The release itself cannot run before a tag. A multi-arch build and push is only proven on the first real release.
- Maintainer, before the next tag: set `GITHUB_TOKEN` (`contents: write`) in CircleCI, create both Docker Hub repositories and confirm push access.
- Two release pipelines running at once are not guarded against (out of scope).
