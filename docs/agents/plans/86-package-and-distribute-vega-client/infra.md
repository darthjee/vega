# infra Plan: Package and distribute vega-client

Main plan: [plan.md](plan.md)

## Shared contracts

See [plan.md](plan.md#shared-contracts): architect produces the two scripts under
`vega-client/packaging/`; this plan runs them.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:24cc083e994be447a52c03abbbabf880b5756f5cebef8195109a47178d239128`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Compose service for the clean install check
Add `vega_client_install`: a pinned official Node.js 22 image (exact version tag), no network,
mounting only `vega-client/packaging/` and `vega-client/pkg/` read-only, running
`sh packaging/check_install.sh pkg`. It must not start with a bare `docker-compose up`.
Relies on: [packaging.md](../../specs/vega-client/packaging.md#required-tests)

### Step 2 — CircleCI jobs
Add `vega_client_pack` (same image as the other vega-client jobs, runs the pack check, persists
`packaging/` and `pkg/` to the workspace) and `vega_client_install` (the pinned Node.js 22 image,
no checkout, attaches the workspace and runs the install check). All pushes and tags; no release
job requires them.
Relies on: [packaging.md](../../specs/vega-client/packaging.md#development)

## Files to Change
- `docker-compose.yml`, `.circleci/config.yml`, `.claude/agents/infra.md` (service table)

## CI Checks
- `.circleci/`, `docker-compose.yml`: `docker-compose run --rm circleci config validate`
