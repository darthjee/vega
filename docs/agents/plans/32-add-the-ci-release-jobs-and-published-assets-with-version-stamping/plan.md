# Plan: Add the CI release jobs and published assets, with version stamping

Issue: [32-add-the-ci-release-jobs-and-published-assets-with-version-stamping.md](../../issues/32-add-the-ci-release-jobs-and-published-assets-with-version-stamping.md)

## Overview
Three tag-only CircleCI jobs publish `darthjee/vega`, the two standalone images and the client assets, driven by scripts in `bin/` with bats tests, plus version stamping and an env-file ignore file for local builds.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:f6ce35a4d142cbfb68c84de91e39340c5e81de772d2fc5870697c4258b2ca4a8`
The spec wins on technical detail; the issue on scope.

See [infra.md](infra.md) for the full plan.
