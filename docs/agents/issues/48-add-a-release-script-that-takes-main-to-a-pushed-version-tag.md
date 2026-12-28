# Add a release script that takes main to a pushed version tag

## Description

Add `scripts/release.sh`, one command that takes the repository from "`main` is ready" to "the tag is pushed": bump versions, release branch, PR, wait for CI, squash merge, wait for CI on `main`, tag, GitHub release. The script never deploys or publishes by itself; CircleCI does that from the tag.

Reference: the implementation in Kerghan (`scripts/release.sh` and `scripts/release/*.sh`, with `scripts/test/release.bats`), which follows the release script guide based on Pidgey.

## Solution

### Command line

`scripts/release.sh [X.Y.Z] [--yes] [--dry-run]` and `--help`. vega releases as a single version, so there are no per-target flags. The version defaults to the README "Next Release" on `origin/main` and must be higher than the latest tag.

### Layout

`scripts/release.sh` only sources the parts and runs `main`. One concern per file under `scripts/release/`: `args.sh`, `preflight.sh`, `branch.sh`, `checks.sh`, `pr.sh`, `merge.sh`, `main_ci.sh`, `tags.sh`, `github_release.sh`. The bump is the existing `scripts/bump_version.sh`. The script runs on the maintainer's machine, so it must work with bash 3.2.

### Behaviour

- Preflight: clean tree (untracked files included), `git` and an authenticated `gh`, `git fetch`. The original checkout is restored on exit.
- Branch `release/X.Y.Z` from `origin/main`; stop if a previous release left a branch or an open PR.
- Green requires the `test` check run to have succeeded and every other check and commit status to be passing, except those named `Codacy*`, which are ignored both on the PR and on the merge commit. A failed query is never green.
- Squash merge pinned to the head seen green, then wait for CI on the merge commit and tag that commit. Tags are never moved.
- Confirmation before the merge and before the tag.
- On failure, print the PR URL and the manual steps left. Exit codes: 1 general, 2 arguments, 3 CI failed, 4 conflicts, 5 cannot merge or timed out.

### GitHub release

The script creates the GitHub release after pushing the tag, as Kerghan does: generated notes, `--latest=false`, and an existing release is left as it is (including one created meanwhile by CI). The release exists even if CI later fails.

`bin/release_standalone_assets.sh` must change to match: after uploading the assets, it marks the release as latest when the tag is the highest one, including when the release already existed. Today it leaves the flags of an existing release alone. `releases/latest/download`, used by the installer, then only moves once the assets are there.

Without Docker Hub credentials that job skips, so the release is never marked latest.

### Out of scope

Resuming an open or merged release PR (Kerghan does not have it either); registry wait; client package releases.

### Tests and docs

bats tests with stubbed `gh` and remote in `bin/test/`, so `make standalone-tests` and its bash 3.2 variant run them; updated tests for `bin/release_standalone_assets.sh`; and a runbook under `docs/agents/` covering the script and the manual release.
