# Plan: Retag the local development image

Issue: [28-retag-the-local-development-image.md](../../issues/28-retag-the-local-development-image.md)

## Overview
Move the local backend build to `dev_vega` and fix the image publishing statements.

## Context
`docker-compose.yml` (`base` anchor) and `make build` (`PUSH_IMAGE`) tag the local build `darthjee/vega`, the name the standalone release will publish.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Retag the local build
- `docker-compose.yml`: `image: darthjee/dev_vega` in the `base` anchor, keeping the "local tag only" comment.
- `Makefile`: `PUSH_IMAGE=$(DOCKER_ID_USER)/dev_$(PROJECT)`. Leave `IMAGE` and `FE_IMAGE` alone.

Relies on: [application.md, Local development image](../../specs/standalone-distribution/application.md#local-development-image)

### Step 2 — Update the docs, comments and spec
The rule to state everywhere: the four `*-base` images (`vega-base`, `circleci_vega-base`, `production_vega-base`, `vite_vega-base`) are published; the leaf images `vega` and `production_vega`, and the local `dev_vega`, are not; the exception is `darthjee/vega`, the planned release image of the standalone distribution (nothing publishes it yet).

In `application.md`, extend "Local development image" to cover the `Makefile` retag and these doc corrections, and narrow the sentence about "the rule that backend images are not published" to the leaf images.

Relies on: [application.md, Release image](../../specs/standalone-distribution/application.md)

## Files to Change
- `docker-compose.yml` — new local tag.
- `Makefile` — `PUSH_IMAGE`, and the "Backend" comment.
- `.claude/agents/infra.md` — `vega_app` and `vega_tests` rows, "Backend image publishing".
- `AGENTS.md` — the backend image family bullet.
- `docs/agents/environment-variables.md` — `DOCKER_ID_USER` row.
- `docs/agents/architecture/infra.md` — the paragraph saying the base images are not actually published.
- `docs/agents/folder-structure.md` — same statement, under `dockerfiles/`.
- `docs/agents/specs/standalone-distribution/application.md` — see Step 2.

## Notes
- No new automated tests. Verify with:
  - `docker-compose config` shows `darthjee/dev_vega` and no `darthjee/vega`.
  - `DOCKER_ID_USER=darthjee make -n build` shows only `vega` and `darthjee/dev_vega` tags.
  - With no `darthjee/dev_vega` image present, `make dev-up` builds it through `base_build` and boots the stack, instead of failing on a pull.
  - `git grep -n 'darthjee/vega\b'` finds only release image references.
- PR description: developers rebuild once, and should run `docker rmi darthjee/vega` to drop the stale local image.
- Editing `application.md` changes the spec revision recorded above; that drift is expected from this issue's own change.
