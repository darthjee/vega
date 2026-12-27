# Infra Plan: test containers and CI jobs

Main plan: [plan.md](plan.md)

## Shared contracts

- `standalone` provides `images` (`<key>=<ref>` lines, usable as `--env-file`; keys used here:
  `bats`, `bash`, `docker`), `standalone/test/compose.bats` and
  `standalone/test/docker_free/`.
- Provide `make standalone-tests` (`bats -r standalone/test`) and
  `make standalone-tests-bash32` (`bats standalone/test/docker_free`), repo mounted read-only
  at `/code`, no Docker socket.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:745bd99c26d14f8f295057dc87728365612ce26fabd4507c4add5fb642651bc9`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Test containers
Add `dockerfiles/standalone_tests/Dockerfile` with build arguments `BATS_IMAGE`,
`DOCKER_CLI_IMAGE` and `BASH_IMAGE`, and two targets:

- default test target: `FROM` the bats image, copying `/usr/local/bin/docker` and the Compose
  plugin (`/usr/local/libexec/docker/cli-plugins/docker-compose`) from the Docker CLI image;
- `bash32` target: `FROM` the bash 3.2 image, copying `/opt/bats` from the bats image.

Verify those paths in the images. No `apk add` or other download. Add compose services
`standalone_tests` and `standalone_tests_bash32` with args `${bats:-}`, `${docker:-}`,
`${bash:-}` (the default keeps other compose commands quiet), and Make targets running
`docker-compose --env-file images run --rm --build <service>`.
Relies on: [Digest pins](../../specs/standalone-distribution/images.md#digest-pins)

### Step 2 — CI jobs and docs
Add `standalone_tests` and `standalone_tests_bash32` to `.circleci/config.yml` on a
`machine` executor with `filters: *all_tags`; each creates the empty `.env` and `.env.prod`
compose expects, then runs the Make target. No existing job requires them. Document the jobs in
`docs/agents/architecture/infra.md` and add the new paths to `.claude/agents/infra.md`.
Relies on: [Jobs](../../specs/standalone-distribution/releases.md#jobs)

## Files to Change
- `dockerfiles/standalone_tests/Dockerfile` — new
- `docker-compose.yml` — two test services, no `ports:`
- `Makefile` — two targets
- `.circleci/config.yml` — two jobs
- `docs/agents/architecture/infra.md`, `.claude/agents/infra.md` — document them

## CI Checks
- `.circleci/`: `docker-compose run --rm circleci config validate`
- `standalone/`: `make standalone-tests` and `make standalone-tests-bash32`

## Notes
- The bats image's entrypoint may differ from what the `bash32` target needs; set
  `ENTRYPOINT`/`command` explicitly for both targets.
