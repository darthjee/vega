# Update the documentation

State the rule once in each place a reader would look: tests use the base file; anything that starts `vega_mysql` or needs a host port loads both files.

## Files to Change
- `README.md` — explain the two files and `VEGA_MYSQL_HOST_PORT` next to "Running the Application"
- `AGENTS.md` — same rule, briefly, in "Development"
- `docs/agents/environment-variables.md` — document `VEGA_MYSQL_HOST_PORT` as local development only, and state that `VEGA_MYSQL_PORT` is the connection port only; point the `NAVI_PORT` row's `3100` at `docker-compose.ports.yml`
- `docs/agents/cache-warmer.md` — start `vega_navi` with both files so port 3100 stays reachable
- `docs/agents/folder-structure.md` — add `docker-compose.ports.yml`
- `docs/agents/architecture/infra.md` — add the two-file rule, and remove the statement that `vega_tests` keeps the dev `mysql` link
- `docs/agents/contributing.md` — add `docker-compose.ports.yml` to the infrastructure row of the checks table
- `.claude/agents/infra.md` — add the new file to the scope, and say where the table's ports are published
- `.claude/agents/backend.md` — run `migration:run` and `migration:revert` on `vega_app` with both files
