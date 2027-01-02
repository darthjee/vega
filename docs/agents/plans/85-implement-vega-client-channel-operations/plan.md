# Plan: Implement vega-client channel operations

Issue: [85-implement-vega-client-channel-operations.md](../../issues/85-implement-vega-client-channel-operations.md)

## Overview
Replace the "not implemented yet" report of `vega-client` with the three channel operations,
including output, error mapping, bounds, retries and interruption. No other layer changes.

## Context
#84 delivered parsing, configuration and `transport.send`. The channel routes already exist in
`backend/src/channel/`.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:c30570710a636b564cf15fda1c0608fc5f5258c7907b54108c582ba08569f271`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Channel operations and tests
Digits-only checks in parsing (before configuration); request building; timeout over the whole
attempt and 10 MiB limit in the transport; response validation, exit codes, redacted diagnostics;
retries for connect and read only; SIGINT/SIGTERM through an abort signal; asynchronous run path.
Relies on: [operations.md](../../specs/vega-client/operations.md),
[configuration.md](../../specs/vega-client/configuration.md),
[testing.md](../../specs/vega-client/testing.md).

### Step 2 — Documentation
Correct the availability notes of the spec and the `vega-client/` row of the folder structure.

## Files to Change
- `vega-client/src/` — `args.ts`, `cli.ts`, `main.ts`, `transport.ts`, plus new modules for the channel requests, responses and retries
- `vega-client/tests/` — specs for the behavior above, including end-to-end runs of the executable
- `docs/agents/specs/vega-client/operations.md`, `specs.md` — availability notes
- `docs/agents/folder-structure.md` — `vega-client/` row

## CI Checks
- `vega-client`: `docker-compose run --rm vega_client_tests yarn coverage` (CI job: `vega_client_tests`)
- `vega-client`: `docker-compose run --rm vega_client_tests yarn lint` (CI job: `vega_client_checks`)

## Notes
- No specialist owns `vega-client/` yet (#86), so the architect implements it; `security` reviews.
