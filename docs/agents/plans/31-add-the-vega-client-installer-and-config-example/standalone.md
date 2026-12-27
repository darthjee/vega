# Standalone Plan: Add the vega client, installer and config.example

Main plan: [plan.md](plan.md)

## Context
The inner stack, the `images` pin file and the bats services already exist (#29). There is no
client or installer. The issue's "Decisions" section is binding.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:f577fb278589a738917dfd6b4a2f1371942e70893c9965edc7e2370ec8ae6caf`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Client skeleton and test harness](standalone/01-client-skeleton.md)
- [02 — Settings and the down, logs and status commands](standalone/02-settings-and-commands.md)
- [03 — up: preflight, secrets and guard](standalone/03-up-preflight.md)
- [04 — up: compare and start](standalone/04-up-start.md)
- [05 — Installer](standalone/05-installer.md)
- [06 — Spec, docs and manual run](standalone/06-spec-and-manual-run.md)

## CI Checks
- `standalone/`: `make standalone-tests` (CI job: `standalone_tests`)
- `standalone/test/docker_free/`: `make standalone-tests-bash32` (CI job: `standalone_tests_bash32`)

## Notes
- Every client and installer test goes in `standalone/test/docker_free/`, which both targets run.
- The repository is mounted read-only in the test containers: tests write only under
  `$BATS_TEST_TMPDIR`. The bash 3.2 image has BusyBox tools, so use no GNU-only flags.
- Never run `vault`, `bats` or shell tooling of the project directly on the host, except the
  manual run of step 06, which needs the user's approval.
- After the steps, `security` reviews the pull request, read-only.
