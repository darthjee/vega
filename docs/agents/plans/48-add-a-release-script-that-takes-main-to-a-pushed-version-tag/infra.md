# Infra Plan: Add a release script that takes main to a pushed version tag

Main plan: [plan.md](plan.md)

## Overview
Add `scripts/release.sh` and `scripts/release/*.sh`, ported from Kerghan (`/Users/darthjee/orca/workspaces/kerghan/seahorse/scripts/`), adjust `bin/release_standalone_assets.sh`, add bats tests and docs.

## Context
vega has one version, bumped by the existing `scripts/bump_version.sh <X.Y.Z>`. CircleCI deploys and publishes from the `X.Y.Z` tag. The required check is the check run `test`; CircleCI jobs report as commit statuses. `main` has no branch protection. The only tag on `origin` is `0.0.1`, while the README "Next Release" is `0.3.4`.

## Steps

- [01 — Release script](infra/01-release-script.md)
- [02 — Mark the release as latest](infra/02-latest-release.md)
- [03 — Tests of the release script](infra/03-release-script-tests.md)
- [04 — Documentation](infra/04-documentation.md)

## CI Checks
- `bin/`, `scripts/`: `make standalone-tests` (CI job: `standalone_tests`)
- `bin/`, `scripts/`: `make standalone-tests-bash32` (CI job: `standalone_tests_bash32`)

## Notes
- The standalone test images (`bats` and `bash:3.2`) have neither `git` nor `jq`, so step 03 installs them in `dockerfiles/standalone_tests/Dockerfile`. The test build then downloads packages, which it did not before.
- `.circleci/config.yml` needs no change.
- `standalone/` is not touched.
