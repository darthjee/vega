# Issue: Add the standalone agent, the inner compose stack and the images pin file

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
This issue implements part of the spec for #15. The spec hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [hub Goal, Scope and Ownership](docs/agents/specs/standalone-distribution/specs.md#ownership), [inner-stack.md](docs/agents/specs/standalone-distribution/inner-stack.md), [security.md](docs/agents/specs/standalone-distribution/security.md)

**Dependencies:** none.

## Problem
Standalone distribution needs its own agent, an inner compose stack that runs vega with MySQL 8.4 and Tent, and a root `images` file that pins every external image by multi-arch digest. None of these exist: there is no `standalone/` folder, no `.claude/agents/standalone.md`, and no `images` file.

## Expected Behavior
- `.claude/agents/standalone.md` exists and `AGENTS.md` lists it.
- The compose test passes through `docker-compose`, without a daemon socket mounted.
- Every `images` entry is a `<repo>:<tag>@sha256:<64 hex>` reference.
- The variable comparison test passes.
- `standalone_tests` and `standalone_tests_bash32` both pass in CI.

## Solution
- Create `.claude/agents/standalone.md` with the ownership from the hub (`standalone/`, and the root `images` file) and add it to `AGENTS.md`. This is the first deliverable, so later issues can dispatch to it.
- Create `standalone/vault/docker-compose.yml` for the three services (`mysql`, `app`, `tent`), with image references taken from `MYSQL_IMAGE`, `VEGA_IMAGE` and `TENT_IMAGE`, following the environment allowlist, volumes, log limits and failure behaviour in `inner-stack.md`. Only `tent` publishes a port, and no service mounts a Docker socket.
- Add `standalone/vault/tent/configuration/` with `configure.php` and `locals.php`.
- Create the root `images` file with `vault`, `mysql`, `tent`, `binfmt`, `buildkit`, `bats`, `bash` and `docker` entries, each `<repo>:<tag>@sha256:<multi-arch index digest>`.
- Add a small Dockerfile for the test container: it starts from the pinned `bats` image (which already has bash) and copies the Docker CLI and the Compose plugin from a pinned Docker CLI image (`docker` key). Both references are passed as build arguments read from `images`, and nothing is downloaded at build or run time.
- Add the `docker` key to the table in `docs/agents/specs/standalone-distribution/images.md`, saying it is used only by the compose test.
- Add the compose test: `docker compose config` checks the fixed literals, required variables fail when missing, no unlisted variable reaches `app`, only `tent` publishes a port, and every service has log limits.
- Add the `images` format check and the test that every backend variable in `docs/agents/environment-variables.md` is in the allowlist or the explicit exclusion list. These Docker-free tests live in their own files (or are tagged), and they and any helpers they load are bash 3.2 compatible.
- Add both CI jobs to `.circleci/config.yml`: `standalone_tests` runs the bats suite, including the compose test, in the test container; `standalone_tests_bash32` runs on bash 3.2 and explicitly selects the Docker-free tests, so no test is skipped silently. The client tests come with #31.
- Security: the `security` agent reviews, read-only, the compose stack in this PR.
