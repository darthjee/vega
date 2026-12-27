# Plan: Add the standalone agent, the inner compose stack and the images pin file

Issue: [29-add-the-standalone-agent-the-inner-compose-stack-and-the-images-pin-file.md](../../issues/29-add-the-standalone-agent-the-inner-compose-stack-and-the-images-pin-file.md)

## Overview

Add the `standalone` agent, the inner compose stack under `standalone/vault/`, the root
`images` pin file, and a bats suite that runs in pinned containers, locally and in two new CI
jobs. Nothing is published and no application code changes.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:745bd99c26d14f8f295057dc87728365612ce26fabd4507c4add5fb642651bc9`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [architect](architect.md): **runs first**, alone; creates the `standalone` agent.
- [standalone](standalone.md)
- [infra](infra.md)

After the implementation, `security` reviews the compose stack and the test container,
read-only.

## Shared contracts

**`images` file** (written by `standalone`, read by `infra`): repository root, one
`<key>=<repo>:<tag>@sha256:<64 hex>` per line, valid as a compose `--env-file`. Keys, all
lowercase: `vault`, `mysql`, `tent`, `binfmt`, `buildkit`, `bats`, `bash`, `docker`.

**Test files** (written by `standalone`, run by `infra`):

- `standalone/test/compose.bats`: needs the Docker CLI and Compose plugin, no daemon.
- `standalone/test/docker_free/*.bats`: bash 3.2 compatible, no Docker. Helpers they load are
  compatible too.
- The repository is mounted read-only at `/code`, the working directory. Tests write only under
  `$BATS_TEST_TMPDIR`.

**Commands** (provided by `infra`):

- `make standalone-tests`: `bats -r standalone/test` in the current-bash test container (all
  tests).
- `make standalone-tests-bash32`: `bats standalone/test/docker_free` in the bash 3.2
  container.
