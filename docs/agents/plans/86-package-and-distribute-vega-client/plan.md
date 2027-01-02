# Plan: Package and distribute vega-client

Issue: [86-package-and-distribute-vega-client.md](../../issues/86-package-and-distribute-vega-client.md)

## Overview
Make the existing `vega-client/` package buildable into an installable npm tarball, with automated
pack and clean-install checks run through Docker Compose and CircleCI, and register the
`vega-client` specialist agent and documentation.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:24cc083e994be447a52c03abbbabf880b5756f5cebef8195109a47178d239128`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [architect](architect.md)
- [infra](infra.md)

The `vega-client` agent does not exist yet, so the architect, as fallback owner, does the package
work of this issue and creates the agent.

## Shared contracts

- `vega-client/packaging/check_pack.mjs`: run with the package folder as working directory
  (`node packaging/check_pack.mjs`), development dependencies installed. Needs Node.js, `npm` and
  `tar`. Writes `pkg/current.tgz` (committed version) and `pkg/next.tgz` (raised version), emptying
  `pkg/` first. Exits non-zero on any failed check.
- `vega-client/packaging/check_install.sh`: POSIX `sh`, run as
  `sh packaging/check_install.sh pkg` from a folder holding only `packaging/` and `pkg/`, in a
  clean Node.js 22 image. No network, no root, no package sources. Exits non-zero on any failure.
- Local commands: `docker-compose run --rm vega_client_tests yarn install`,
  `docker-compose run --rm vega_client_tests node packaging/check_pack.mjs`, then
  `docker-compose run --rm vega_client_install`.
- CircleCI jobs: `vega_client_pack` and `vega_client_install`, on every push and tag; no release
  job requires them.
