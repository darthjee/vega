# Standalone Plan: compose stack, images pins and tests

Main plan: [plan.md](plan.md)

## Shared contracts

- Produce `images` at the root: `<key>=<repo>:<tag>@sha256:<64 hex>` per line, keys `vault`,
  `mysql`, `tent`, `binfmt`, `buildkit`, `bats`, `bash`, `docker`.
- Produce `standalone/test/compose.bats` and `standalone/test/docker_free/*.bats`. The repo is
  mounted read-only at `/code`; write only under `$BATS_TEST_TMPDIR`.
- `infra` provides `make standalone-tests` (all) and `make standalone-tests-bash32`
  (`docker_free` only).

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:745bd99c26d14f8f295057dc87728365612ce26fabd4507c4add5fb642651bc9`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Pin the images](standalone/01-images.md)
- [02 — Add the inner compose stack](standalone/02-compose-stack.md)
- [03 — Add the tests](standalone/03-tests.md)

## CI Checks
- `standalone/`: `make standalone-tests` (CI job: `standalone_tests`)
- `standalone/`: `make standalone-tests-bash32` (CI job: `standalone_tests_bash32`)
