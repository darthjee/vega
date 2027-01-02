# Plan: Implement the vega-client CLI and token configuration

Issue: [84-implement-the-vega-client-cli-and-token-configuration.md](../../issues/84-implement-the-vega-client-cli-and-token-configuration.md)

## Overview
Create the `vega-client/` TypeScript package with command parsing, configuration and the
transport foundation, plus its compose service and CircleCI jobs. Channel operations (#85) and
packaging (#86) are not part of it.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:c30570710a636b564cf15fda1c0608fc5f5258c7907b54108c582ba08569f271`
The spec wins on technical detail; the issue on scope.

## Agents involved

- architect (fallback owner): `vega-client/` and `docs/agents/`, described below
- [infra](infra.md): compose service and CircleCI jobs

## Shared contracts

- Folder `vega-client/`; Yarn; Node.js 22 or later; no runtime dependencies.
- `package.json` scripts: `build`, `lint`, `lint_fix`, `test`, `coverage` (writes
  `coverage/lcov.info`).
- Compose service `vega_client_tests`, mounting `./vega-client` at `/home/node/app`.
- Tests generate TLS certificates at run time with the `openssl` CLI, so the test image must
  provide it.

## Implementation Steps

### Step 1 — Package and source
`package.json`, TypeScript, Jest and ESLint following the backend; `src/` with argument parsing
(`util.parseArgs`, repeated options detected), configuration, redaction, transport
(`node:http`/`node:https`, dedicated agent, `rejectUnauthorized: true`) and the entry point.
A valid channel command reports "not implemented" and exits `1` without a request.
Relies on: [cli.md](../../specs/vega-client/cli.md),
[configuration.md](../../specs/vega-client/configuration.md)

### Step 2 — Tests and docs
Jest specs for every required test of `cli.md` and `configuration.md` that this issue owns,
against local mock servers. Add `vega-client/` to `folder-structure.md`.
Relies on: [testing.md](../../specs/vega-client/testing.md#required-tests)

## CI Checks
- `vega-client`: `docker-compose run --rm vega_client_tests yarn coverage` and `yarn lint`

## Notes
- The `vega-client` specialist agent is added by #86.
- `security` reviews token handling and TLS guarantees.
