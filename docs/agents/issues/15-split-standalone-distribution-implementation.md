# Issue: Split standalone distribution implementation

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
#10 adds a Vault-based standalone distribution to vega. Its design is written first as a spec; this issue turns that spec into implementation work.

This is the implementation split for #10. The spec was written by the earlier sub-issue of the split. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## Problem
The standalone distribution is designed but not yet broken into implementation issues.

## Expected Behavior
- The hub's `Status` is `Implementing`.
- This issue has been split into implementation sub-issues that carry the same pointer.

## Solution
### What to do

- Once the hub is `Ready`, run `/arcanum-split-issue` on this issue. That is the spec-driven split: it breaks the work into implementation issues that implement the spec's sections.
- Set the hub's `Status` to `Implementing`.

### Implementation decisions

Settled during enhancement. The hub stays the source of truth; these fill the gaps it leaves open. The split must carry each one into the sub-issue it belongs to, and that sub-issue updates the hub in the same PR (`docs/agents/specs.md#lifecycle`).

#### Scope boundaries

- In scope: splitting the hub's first version into implementation issues and moving the hub to `Implementing`.
- Out of scope: writing code, the fold (#16) and everything the hub lists as later.
- No dependency on the API token work (#7). Both add a proxy middleware to the two `rules/backend.php` files, so whichever lands second rebases and keeps both.

#### Alternative solutions

The decisions of #10 and of the hub are not reopened.

- Rejected: one implementation issue per spec part. `application.md` spans three owners (`backend`, `proxy`, `infra`), and the parts depend on each other.
- Rejected: a single implementation issue, which is too large to review.

#### Gaps in the hub

- **Local image tag:** the `build` target of the `Makefile` also tags `$(DOCKER_ID_USER)/vega`, which would shadow the published release image. It is retagged to `dev_vega` together with the compose `base` anchor. Comments and agent docs saying the backend image is never published are updated for the `darthjee/vega` exception.
- **Image names:** the release scripts, client and compose stack use the literal `darthjee/` namespace, not `$DOCKER_ID_USER`, since released clients depend on fixed names.
- **Compose test runner:** the bats images have no `docker compose`. The compose test runs in a container with the Docker CLI, the Compose plugin and bats, pinned in `images`. `docker compose config` needs no daemon, so no socket is mounted.
- **Smoke test variants:** `releases.md` runs it on the offline digest only, `images.md` expects both variants. It runs on both before any floating tag moves; the no-network check applies to the offline one only.
- **Local smoke test:** the online image cannot pull an unpublished application image from inside the inner daemon, so `make standalone-smoke` builds and tests the offline variant from the local build by default.

#### Edge cases

- The edge cases of the hub parts apply unchanged.
- A tag pushed while the implementation is incomplete must publish nothing: the release jobs are added by the last implementation issue.
- The highest-version check for floating tags fetches all git tags first.

#### Backward compatibility

- The hub's compatibility table is binding: Render deploy, existing tag jobs, default `Secure` cookies and health probes are unchanged, and no existing CI job requires a new one.
- The forwarded-host middleware reaches the production proxy, so its issue proves that production behaviour does not change.

#### Testing strategy

- Each sub-issue carries the `Required tests` of its hub parts, plus tests for the gaps above that it implements.
- All runs go through `docker-compose` or `make`.
- The bats CI jobs are added by the first issue that introduces bats tests, and extended by later ones.
- The arm64 offline check is manual, on an arm64 host, after the first release. It does not block closing the release issue.

#### Security and performance

- `security.md` applies unchanged. `security` reviews, read-only, the PRs for the cookie setting, the proxy middleware and the compose stack.
- Running the smoke test on both variants makes the release slower; this is accepted, since floating tags must not move to an image that was never booted.

#### Manual prerequisites

Before the first release, the maintainer sets `GITHUB_TOKEN` (`contents: write`) in CircleCI and confirms that the Docker Hub account can push `darthjee/vega` and `darthjee/vega-standalone`.

### Split

Seven implementation issues:

| # | Issue | Agents | Blocked by |
| --- | --- | --- | --- |
| 1 | Report name and version in the health endpoint and add `VEGA_COOKIE_SECURE` | `backend` | none |
| 2 | Normalize the forwarded host in the proxy | `proxy` | none |
| 3 | Retag the local development image | `infra` | none |
| 4 | Add the `standalone` agent, the inner compose stack and the `images` pin file | `standalone`, `infra` | none |
| 5 | Build the online and offline standalone images, with the smoke test | `infra`, `standalone` | 1, 2, 3, 4 |
| 6 | Add the `vega` client, installer and `config.example` | `standalone`, `infra` (CI, bash 3.2) | 4 |
| 7 | Add the CI release jobs and published assets, with version stamping | `infra` | 5, 6 |

Rationale: each issue has one main owner, the first four can run in parallel, and publishing comes last so nothing half-built is released.

The `standalone` agent does not exist until issue 4 creates it, so the agent file is the first thing issue 4 delivers.

### Dependencies

Was blocked by the spec generation issue (#14), which is closed; nothing blocks the split.
