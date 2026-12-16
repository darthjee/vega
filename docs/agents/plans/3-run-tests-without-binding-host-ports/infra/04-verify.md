# Verify

Run the checks from the issue's acceptance criteria. Report any that cannot be run instead of assuming they pass.

`.env` and `.env.prod` must exist for `docker-compose config`. If either is missing, create it for the check (`.env` from `.env.dev.sample`, `.env.prod` empty) and remove it afterwards. Never overwrite an existing one. Stop only containers started for these checks.

1. `docker-compose config` shows no `published` entry.
2. `docker-compose -f docker-compose.yml -f docker-compose.ports.yml config` shows the seven mappings, all with `host_ip: 127.0.0.1`.
3. With host port 3306 taken by another container, run:
   - `docker-compose run --rm vega_tests yarn test`
   - `docker-compose run --rm vega_tests yarn test:integration`
   - `docker-compose run --rm vega_fe yarn test`
   - `docker-compose run --rm proxy_tests`
   - `docker-compose run --rm proxy_lint`

   Repeat with ports 3000, 3010, 3030, 3050 and 3100 taken too. Confirm that `vega_mysql` was never created.
4. Free the ports and start the stack with `make dev-up`. Check that ports 3000, 3010 and 3030 answer on `localhost`, and note the container ID of `vega_mysql`.
5. With the stack up, run a `vega_tests` command and then `make setup`. The `vega_mysql` container ID and its published port must not change.

The integration suite may need `vega_mysql_test` to finish booting first. If it fails only on connection, retry once the database is ready and report it; that is existing behaviour.

## Files to Change
- None
