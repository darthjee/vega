# Issue: Run tests without binding host ports

## Description

Run Vega's tests without publishing any host port, so they never collide with other projects or local services. Port mappings move to an opt-in Compose file used only by development commands.

## Problem
A host port can only be bound once. Running Vega's backend tests currently starts the dev database, which publishes a host port, so the tests fail to start whenever another project's container (or a local MySQL) already uses that port, and vice versa.

`vega_tests` pulls in `vega_mysql` (published on `$VEGA_MYSQL_PORT`, `3306` by default) through two paths:

- its own `links` entry, `vega_mysql:mysql`;
- its dependency on `base_build`, which inherits the same link from the `base` anchor.

The integration suite does not need that database: it uses `vega_mysql_test`, which publishes no port. Unit and e2e specs use fakes and need no database.

`proxy_tests` and `proxy_lint` publish nothing, and `docker-compose run vega_fe` does not publish the service's ports, so neither is affected.

## Expected Behavior

- `docker-compose config` on the base file shows no published ports.
- With both files, `docker-compose config` shows the ports in the table above, all bound to `127.0.0.1`.
- Backend unit, e2e and integration tests, frontend tests, and proxy tests and lint run while host ports 3306, 3000, 3010, 3030, 3050 and 3100 are taken by other processes.
- Running `vega_tests` does not start, stop or recreate `vega_mysql`, including while the dev stack is up.
- `make dev` and `make setup` do not recreate `vega_mysql` while the dev stack is up.
- `make dev-up` still serves the app on its current ports at `localhost`.

## Solution

Follow the approach already used in Majora: keep port mappings out of the base Compose file and put them in a separate, opt-in file. Test commands use the base file only; development commands load both files.

### Compose files

- Remove every `ports:` entry from `docker-compose.yml`. Containers keep talking to each other over the Compose network, by service name or link alias.
- Add `docker-compose.ports.yml` holding only the port mappings. The name matters: Compose auto-loads `docker-compose.override.yml`, but not this file.
- Bind every port to `127.0.0.1` instead of `0.0.0.0`, so the dev services are reachable from this machine only, not the LAN.
- Override `links` on `vega_tests` and `base_build` so neither references `vega_mysql`. `vega_tests` keeps its `vega_mysql_test:mysql_test` link.

| Service | Host port | Container port |
|---|---|---|
| `vega_mysql` | `${VEGA_MYSQL_HOST_PORT:-3306}` | 3306 |
| `vega_app`, `vega_prod_app` | 3030 | 8080 |
| `vega_fe` | 3010 | 8080 |
| `vega_proxy` | 3000 | 80 |
| `vega_navi` | 3100 | 3000 |
| `vega_phpmyadmin` | 3050 | 80 |

### MySQL host port variable

`VEGA_MYSQL_PORT` currently sets both the published host port and the port the backend connects to. Add `VEGA_MYSQL_HOST_PORT` (default `3306`) to `.env.dev.sample` for the host side. `VEGA_MYSQL_PORT` then means only the connection port.

### Make targets

- `make tests`: base file only.
- `make dev-up`, `make dev` and `make setup`: both files, through a shared Makefile variable.

`dev` and `setup` need both files because they depend on `vega_mysql`. With the base file only, Compose sees a changed configuration and recreates a running `vega_mysql` without its port, dropping the dev stack's database connections. This was reproduced with Compose 2.40.0.

### Documentation

- `README.md`, `AGENTS.md`: the two files, when to use each, and the new variable.
- `docs/agents/environment-variables.md`: `VEGA_MYSQL_HOST_PORT`, and the narrower meaning of `VEGA_MYSQL_PORT`.
- `docs/agents/cache-warmer.md`: start Navi with both files so its UI stays reachable on port 3100.
- `.claude/agents/infra.md`: services table and the two-file rule.
- `.claude/agents/backend.md`: run the `vega_app` migration commands with both files.

## Backward compatibility

- A plain `docker-compose up <service>` no longer publishes ports. Anyone who wants them must pass both files or use the make targets.
- Services are no longer reachable from other devices on the LAN.
- Anyone who customised the host port through `VEGA_MYSQL_PORT` must move that value to `VEGA_MYSQL_HOST_PORT`.
- CircleCI does not use these Compose services, so the pipeline is unaffected.

## Alternatives considered

- **Configurable or random host ports for tests:** still publishes ports that no test uses.
- **`docker-compose.override.yml`:** loaded automatically, so tests would publish ports again.
- **Compose profiles:** they enable or disable whole services, not port mappings.
- **Only dropping the `vega_mysql` links:** fixes today's collision, but a future dependency could bring it back unnoticed.

## Out of scope

- Running two checkouts of Vega at once: fixed `container_name` values would still clash.
- Running development stacks of several projects at once: `make dev-up` still needs its ports free.
- New make targets for Navi, phpMyAdmin or the production app.
