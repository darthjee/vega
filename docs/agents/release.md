# Release

How a vega version is released: `scripts/release.sh` takes `main` from "ready" to "the tag is
pushed". The script never deploys or publishes by itself; CircleCI does that from the `X.Y.Z` tag
(see [Architecture — Infra](architecture/infra.md)).

## Usage

```bash
scripts/release.sh [X.Y.Z] [--yes] [--dry-run]
scripts/release.sh --help
```

It runs on the maintainer's machine (bash 3.2 is enough) and needs `git` and an authenticated
`gh`.

| Argument | Effect |
|----------|--------|
| `X.Y.Z` | Version to release, higher than the latest tag. Default: the README "Next Release" on `origin/main` |
| `--yes` | Skips both confirmations, **including the tag one**, which deploys and publishes |
| `--dry-run` | Stops after the local release commit: no push, PR, merge, tag or release. Delete the branch it leaves (`git branch -D release/X.Y.Z`) before the next run |
| `--help` | Prints the usage |

## Steps

The code is one concern per file under `scripts/release/`.

1. Preflight: `gh` is authenticated, the tree is clean (untracked files included) and
   `git fetch --prune --tags origin` works. The original checkout is restored on exit.
2. Branch `release/X.Y.Z` from `origin/main`. It stops if that branch exists locally or on
   `origin`, or has an open PR.
3. `scripts/bump_version.sh X.Y.Z` (README, both `package.json` files, `standalone/bin/vega`,
   `standalone/install.sh`), committed as `Release X.Y.Z`.
4. Push the branch and open the PR into `main`.
5. Wait for the PR to be green and mergeable.
6. Confirm, then squash merge, pinned to the head seen green (`--match-head-commit`). A PR
   already merged by someone else is not merged again.
7. Wait for CI on the merge commit in `main`.
8. Confirm, then tag that commit and push the tag. An existing tag is never moved: one on another
   commit stops the script.
9. Create the GitHub release (generated notes, `--latest=false`). An existing one is left as it
   is.

A confirmation with no input counts as "no". Each wait queries every 30 seconds for up to 30
minutes.

## What counts as green

- The `test` check run has succeeded.
- Every other check run and commit status is `success`, `neutral` or `skipped`.
- Checks whose name starts with `Codacy` are ignored, whatever their state, on the PR and on the
  merge commit.

A failed query is retried and never counts as green.

## Exit codes

| Code | Meaning |
|------|---------|
| 0 | Released (or dry run done) |
| 1 | General failure: preflight, leftover branch or PR, bump, push, declined confirmation, tag conflict, GitHub release |
| 2 | Invalid arguments, or a version not higher than the latest tag |
| 3 | CI failed, on the PR or in `main` |
| 4 | The PR has merge conflicts |
| 5 | The PR cannot be merged, was closed, or a wait timed out |

## The latest release

The script's release is not marked latest. The `release-standalone-assets` job uploads the assets
and then marks the release latest when its tag is the highest one, so
`releases/latest/download` (used by the installer) only moves once the assets are there.

Without the Docker Hub credentials that job skips, so the release is **never** marked latest. Do
not mark it by hand without its assets.

## When a release stops halfway

On failure the script prints the PR URL and the manual steps left. Resuming is not supported:
running it again does not pick up an open or merged release PR. Finish by hand from where it
stopped:

| Stopped | Do |
|---------|----|
| Before the merge | Either finish with the [manual release](#manual-release), or close the PR, delete the branch (`git branch -D release/X.Y.Z`, `git push origin --delete release/X.Y.Z`) and run the script again |
| Merged, no tag | Wait for CI on the merge commit, then tag it (steps 4 and 5 below). Do not run the script again: the README now points at the next version |
| Tagged, no GitHub release | Create it (step 6 below) |

The script leaves the release branch behind, also after a successful release.

If CI fails on the tag, the GitHub release already exists and is not latest. Rerun the failed jobs
in CircleCI; the publish jobs are safe to rerun.

## Manual release

1. Create `release/X.Y.Z` from `origin/main`, run `scripts/bump_version.sh X.Y.Z` and commit the
   changes as `Release X.Y.Z`.
2. Push the branch, open a PR into `main` and wait for it to be [green](#what-counts-as-green).
3. Squash merge it and wait for CI on the merge commit in `main`.
4. Tag the merge commit: `git fetch origin && git tag X.Y.Z <merge commit>`.
5. Push the tag, which deploys and publishes: `git push origin refs/tags/X.Y.Z`.
6. `gh release create X.Y.Z --verify-tag --title X.Y.Z --generate-notes --latest=false`
