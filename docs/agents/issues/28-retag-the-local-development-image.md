# Issue: Retag the local development image

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [application.md local development image](docs/agents/specs/standalone-distribution/application.md#local-development-image)

## Problem

The `base` anchor in `docker-compose.yml` tags the local build `darthjee/vega`, which would shadow the published release image `darthjee/vega`. The `Makefile` `build` target also tags `$(DOCKER_ID_USER)/vega`. Standalone distribution publishes `darthjee/vega`, so local builds must move to a different name first.

## Expected Behavior

- `docker-compose` config and `make build` use `dev_vega` and never `darthjee/vega`.
- `make dev-up` still boots the full stack from a fresh local build.
- The `infra` agent file names the new tag.
- No permanent or agent doc says the backend base images are unpublished.

## Solution

### What to do

- Retag the `base` anchor of `docker-compose.yml` from `darthjee/vega` to `darthjee/dev_vega`, keeping its "local tag only" comment. `vega_app`, `vega_tests` and `base_build` inherit it.
- In the `Makefile`, change `PUSH_IMAGE` from `$(DOCKER_ID_USER)/$(PROJECT)` to `$(DOCKER_ID_USER)/dev_$(PROJECT)`, so both the plain and the `:$(BASE_VERSION)` tags of the `build` target move.
- Update the `infra` agent file (`.claude/agents/infra.md`): the `vega_app` and `vega_tests` rows of the services table, and "Backend image publishing".
- Correct the statements about backend image publishing (see below) in the `Makefile` comment, `AGENTS.md`, `.claude/agents/infra.md`, `docs/agents/environment-variables.md` (`DOCKER_ID_USER`), `docs/agents/architecture/infra.md` and `docs/agents/folder-structure.md`.
- Update `application.md` of the spec to cover the `Makefile` retag and these doc corrections, in the same PR.
- Say in the PR that developers rebuild once, and that they should drop the stale local image with `docker rmi darthjee/vega`, so it is not mistaken for the release image.

### Scope boundaries

Out of scope:

- The bare local `vega` tag (`IMAGE`) of `make build`: it has no namespace, so it cannot shadow `darthjee/vega`.
- The `darthjee/production_vega` tag and the Dockerfiles.
- Publishing `darthjee/vega` itself, which belongs to the release jobs issue (#32).
- Other outdated entries in the `infra` agent's services table (Tent and Navi versions).

### Backend image publishing statements

Several docs say the whole backend image family, base images included, is not published to Docker Hub. That is wrong: `vega-base`, `circleci_vega-base`, `production_vega-base` and `vite_vega-base` are all published. The corrected rule is:

- the four `*-base` images are published;
- the leaf images (`vega`, `production_vega`) are not, and neither is the local `dev_vega`;
- the exception is `darthjee/vega`, the release image of the standalone distribution. Describe it as the planned release image, since nothing publishes it yet.

### Alternatives considered

- **Removing the `$(DOCKER_ID_USER)` tags from `make build`:** rejected, as it changes more than the name and the hub only asks to avoid shadowing.
- **A `:dev` tag on `darthjee/vega`:** rejected, the hub fixes the name `darthjee/dev_vega`, and a separate repository name cannot collide with release tags.

### Edge cases and backward compatibility

- On a machine without `darthjee/dev_vega`, compose must build it through `base_build` rather than fail trying to pull it (the image is not on Docker Hub).
- CI, the Render deploy and `bin/image.sh` do not use either tag, so they are unaffected.
- No performance or security impact beyond removing the risk of running a local build in place of the release image.

### Testing strategy

No new automated tests. Manually:

- `docker-compose config` shows `darthjee/dev_vega` and no `darthjee/vega`.
- `DOCKER_ID_USER=darthjee make -n build` shows only `vega` and `darthjee/dev_vega` tags.
- With no `darthjee/dev_vega` image present, `make dev-up` builds it and boots the stack.
- `git grep` finds no `darthjee/vega` local tag left outside the spec and its release references.

### Dependencies

None.

## Benefits

A local build can no longer be run in place of the published release image.
