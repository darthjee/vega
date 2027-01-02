# infra Plan: Implement the vega-client CLI and token configuration

Main plan: [plan.md](plan.md)

## Shared contracts

- Folder `vega-client/`; Yarn; Node.js 22 or later.
- `package.json` scripts: `build`, `lint`, `test`, `coverage` (writes `coverage/lcov.info`).
- Compose service `vega_client_tests`, mounting `./vega-client` at `/home/node/app`.
- The test image must provide the `openssl` CLI.

## Implementation Steps

### Step 1 — Compose service
Add `vega_client_tests`, reusing an existing Node image, with no database link and no ports.

### Step 2 — CircleCI jobs
Test and lint jobs on every push, with the shape of the other packages. The test job uploads
coverage; `coverage-final` waits for it. Release jobs do not depend on the new jobs.

## Files to Change
- `docker-compose.yml` — new service
- `.circleci/config.yml` — new jobs
- `.gitignore` — `vega-client/` build outputs

## CI Checks
- `.circleci`: `docker-compose run --rm circleci config validate`
