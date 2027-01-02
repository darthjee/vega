# architect Plan: Package and distribute vega-client

Main plan: [plan.md](plan.md)

## Shared contracts

See [plan.md](plan.md#shared-contracts): this plan produces `packaging/check_pack.mjs` and
`packaging/check_install.sh`; infra runs them.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:24cc083e994be447a52c03abbbabf880b5756f5cebef8195109a47178d239128`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Package metadata and checks
Add `bin`, `files` (`dist`) and `scripts.prepack` (empty `dist/`, then compile) to
`package.json`; write the short package README; add the two packaging checks and lint them.
`check_pack.mjs` works on a temporary copy of the package: missing `dist/`, stale `dist/`,
tarball contents, and a newer version for the upgrade check. `check_install.sh` installs into a
temporary prefix, checks `--version`, upgrades and uninstalls.
Relies on: [packaging.md](../../specs/vega-client/packaging.md)

### Step 2 — Specialist agent and documentation
Add `.claude/agents/vega-client.md` and `.claude/scripts/check_vega-client.sh`; update
`AGENTS.md`, the architect's agent table, `folder-structure.md`, `contributing.md` and
`architecture/infra.md` for the new agent and CI jobs; ignore `vega-client/pkg/`.
Relies on: [packaging.md](../../specs/vega-client/packaging.md#location-and-ownership)

## Files to Change
- `vega-client/package.json`, `vega-client/README.md`, `vega-client/packaging/*`
- `.claude/agents/vega-client.md`, `.claude/agents/architect.md`, `.claude/scripts/check_vega-client.sh`
- `AGENTS.md`, `.gitignore`, `docs/agents/folder-structure.md`, `docs/agents/contributing.md`,
  `docs/agents/architecture/infra.md`

## CI Checks
- `vega-client/`: `docker-compose run --rm vega_client_tests yarn coverage` (CI job: `vega_client_tests`)
- `vega-client/`: `docker-compose run --rm vega_client_tests yarn lint` (CI job: `vega_client_checks`)
- `vega-client/`: the pack and install checks of the shared contracts (CI jobs: `vega_client_pack`, `vega_client_install`)
