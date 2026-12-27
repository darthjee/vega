# Issue: Build the online and offline standalone images, with the smoke test

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
Standalone distribution ships two images built on `darthjee/vault`: the online `darthjee/vega-standalone` and an offline variant that carries image tarballs. A smoke test must boot the image and check it before any floating tag moves. It builds on the inner stack (#29), the proxy middleware (#27), the health fields and cookie setting (#26) and the dev image retag (#28), all already merged.

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [images.md](docs/agents/specs/standalone-distribution/images.md), [hub Required tests](docs/agents/specs/standalone-distribution/specs.md#required-tests), [releases.md smoke test](docs/agents/specs/standalone-distribution/releases.md#smoke-test)

**Dependencies:** #26, #27, #28 and #29 (all closed).

## Problem
There is no `dockerfiles/standalone/`, no smoke test and no `make standalone-smoke`: the standalone images cannot be built, and nothing checks them before a release.

## Expected Behavior
- `make standalone-smoke` passes on amd64 through `make`, shown by one green run of a temporary CI job (removed before merge).
- The offline variant boots on a Docker network with no external access.
- The image reports `"app":"vega"` and the version of `backend/package.json`, and no demo user exists.
- The image tests pass through `docker-compose` or `make`.

## Solution
- Add `dockerfiles/standalone/Dockerfile` with a frontend stage (`darthjee/vite_vega-base`, on the build platform) and a `standalone` target `FROM darthjee/vault`. It copies `standalone/vault/`, the production Tent rules, the extension runtime files and the frontend build into `/vault`, and writes `/vault/.env` with the image references.
- Add a `standalone-offline` target `FROM standalone` that copies the architecture's tarballs (`vega.tar`, `mysql.tar`, `tent.tar`) into `/vault/images/`, strips the digests from `/vault/.env`, and sets `COMPOSE_UP_ARGS="--pull never"`.
- Add the per-Dockerfile ignore file.
- Add `standalone/scripts/smoke_test.sh` and `make standalone-smoke`. It boots the image with `--privileged`, checks `/health.json` through Tent (`"app":"vega"` and the expected version) and `/`, registration and login over `http://127.0.0.1` with a cookie lacking `Secure`, no demo user, a restart keeping the volume, no secret baked into the image, and for the offline image a start on a network with no external access. `make standalone-smoke` builds and tests the offline variant from the local build by default.
- Add the image-level tests: `/vault/.env` holds only the three image variables, matching `images`.

### Scope

- Out of scope: any push to a registry, the CI release jobs (#32), the client and installer (#31), and the permanent docs fold (#16).
- The test asserting that the Vault version matches `standalone/install.sh` moves to #31, which creates that file. It is removed from this issue's "What to do".
- Ownership: `dockerfiles/standalone/`, the build script and the Makefile target belong to `infra`; the smoke test belongs to `standalone`.

### Build

- `bin/build_standalone.sh` holds the build steps, so the release jobs of #32 can reuse them. `make standalone-smoke` runs it and then the smoke test.
- All external references come from the root `images` file as build arguments without defaults.
- A local build has no published `darthjee/vega`, so it builds the image from `dockerfiles/production_vega/Dockerfile` and tags it `darthjee/vega:<v>`, with `<v>` from `backend/package.json`.
- Base image tags come from the root `version` file, never `latest`; arm64 uses the `-arm64` suffix. This also applies to the frontend stage, according to the build platform.
- Tarballs are passed as a named build context (`--build-context tarballs=<dir>`, laid out as `<dir>/<arch>/`).
- Images for the tarballs are fetched per platform, since a pull by tag under the containerd image store can leave the wrong architecture in place:
  1. read the platform manifest digest from the pinned reference (`docker buildx imagetools inspect`), requiring exactly one match and ignoring attestation entries;
  2. `docker pull <repo>@<platform digest>`;
  3. `docker tag` it to the plain `<repo>:<tag>`;
  4. check `docker image inspect -f '{{.Architecture}}'`;
  5. `docker save` only that platform.
- That function has bats tests with a stubbed `docker`, under `bin/test/`, run through `make standalone-tests`.
- The offline stage strips `@sha256:...` from `/vault/.env` and fails the build if any is left.
- The offline stage declares `ARG TARGETARCH`; building the `standalone` target must work without the tarball context.
- The per-Dockerfile ignore file is `dockerfiles/standalone/Dockerfile.dockerignore` (requires BuildKit), written as an allowlist.

### Smoke test

- `smoke_test.sh` takes the image reference and the variant as arguments, so #32 can pass a pushed digest.
- The default target builds both variants, runs the static checks on both, and boots the offline one.
- The online image can also be booted before any release: an optional `SMOKE_PRELOAD_DIR` mounts a folder of `docker save` tarballs (the local `darthjee/vega`) at `/vault/images`. `mysql` and `tent` are still pulled by digest.
- Static checks (the "image-level tests"): `/vault/.env` holds only `VEGA_IMAGE`, `MYSQL_IMAGE` and `TENT_IMAGE`, matching `images`; no other env file under `/vault`; no secret in the image configuration or history.
- The offline image boots on an `--internal` network. HTTP checks run with `docker exec` and BusyBox `wget` against `http://127.0.0.1` (checked in `darthjee/vault:0.4.0`: `-S` shows the status and `Set-Cookie` on 2xx; on other statuses it exits non-zero and shows only the status line). POSTs send an `Origin` matching `FRONTEND_BASE_URL`.
- Offline checks also assert that an outside request fails, that `COMPOSE_UP_ARGS` holds `--pull never`, and that every inner image exists in the inner daemon by its plain tag.
- While waiting, the test fails at once if the outer container has stopped.
- The test passes generated secrets, `VEGA_COOKIE_SECURE=loopback` and `FRONTEND_BASE_URL=http://127.0.0.1`.
- "No demo user": `auth_users` is empty before the registration.
- Restart: stop with a 60s timeout, remove the container, run again with the same data volume, and log in with the same user.
- Container, volume and network names are unique per run (never `vault-vega`), and a trap removes them. Waiting on health has a deadline and dumps the logs on failure.

### Proving amd64

The development machine is arm64 and the release job only arrives with #32. The pull request of this issue adds a temporary smoke job on the amd64 CircleCI `machine` executor, which builds `darthjee/vega:<v>` and the standalone images itself and runs `make standalone-smoke`. After one green run, the job is removed before merge. arm64 is checked by hand with the same target.

Alternatives rejected: a permanent per-push job (pipeline cost, beyond the spec) and deferring to #32 (code that only runs on tags fails late).
