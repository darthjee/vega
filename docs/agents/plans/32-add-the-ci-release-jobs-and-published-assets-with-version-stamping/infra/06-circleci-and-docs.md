# CircleCI jobs, ignore file and docs

Add the three jobs to `.circleci/config.yml`, all `machine: image: ubuntu-2404:current` with `filters: *tags_only`:

| Job | Requires | Workspace |
| --- | --- | --- |
| `release-vega` | `backend_tests`, `backend_integration`, `backend_checks`, `jasmine`, `frontend-checks`, `proxy_extension_tests`, `proxy_lint`, `release-production_vega-base(-arm64)` | persists `release/` |
| `release-standalone` | `release-vega`, `release-vite_vega-base(-arm64)`, `standalone_tests`, `standalone_tests_bash32` | attaches and persists `release/` |
| `release-standalone-assets` | `release-standalone`, `release` | attaches |

Raise `no_output_timeout` (30m) on the build steps. The assets job installs a pinned `gh` tarball checked with `sha256sum -c` (take the checksum from the official release, as in Kerghan's config). No existing job gains a `requires` entry.

Add `dockerfiles/production_vega/Dockerfile.dockerignore` with `**/.env*`, and check that `bin/build_standalone.sh` still builds `darthjee/vega`.

Update the sentences saying nothing publishes `darthjee/vega`, and add the three jobs to the CI job table and graph of the infra docs.

Relies on: [releases.md, Jobs](../../../specs/standalone-distribution/releases.md#jobs) and [CI variables](../../../specs/standalone-distribution/releases.md#ci-variables)

## Files to Change
- `.circleci/config.yml` — three jobs and their workflow entries
- `dockerfiles/production_vega/Dockerfile.dockerignore` — new
- `Makefile`, `AGENTS.md`, `.claude/agents/infra.md`, `docs/agents/architecture/infra.md`, `docs/agents/environment-variables.md`, `docs/agents/folder-structure.md` — publishing statements, jobs and CI variables
