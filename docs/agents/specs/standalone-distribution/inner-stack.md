# Inner stack

Part of the [standalone distribution spec](specs.md).

`standalone/vault/` is copied to `/vault` in the standalone image, where Vault runs
`docker compose up`.

## Services

| Service | Image | Role |
| --- | --- | --- |
| `mysql` | `mysql:8.4.11` | Database. Health check: `mysqladmin ping` over TCP, `start_period` 120s. |
| `app` | `darthjee/vega:<v>` | Backend on port `8080`. Waits for `mysql` to be healthy. |
| `tent` | `darthjee/tent` | The only published port (`80:80`). Serves the built frontend and proxies `.json`. |

All three use `restart: unless-stopped`. There is no Vite, Navi, phpMyAdmin or log collector, and
no service mounts the Docker socket.

## Proxy configuration

Mounted read-only into the `tent` service:

| Container path | Source |
| --- | --- |
| `/var/www/html/configuration/rules/` | `proxy/prod_configuration/rules/`, copied at image build |
| `/var/www/html/configuration/configure.php`, `locals.php` | committed in `standalone/vault/tent/configuration/` |
| `/var/www/html/extension/` | `proxy/extension/loader.php` and `lib/`, copied at image build |
| `/var/www/html/static/` | the frontend build |

`locals.php` holds `$backendHost = 'http://app:8080/'`, `$staticRoot = '/var/www/html'` and
`$cacheFolder = './cache'`. It contains no secret. `configure.php` loads the rules in the
production order (frontend, backend, redirects). The API cache lives inside the `tent` container
and is discarded with it.

## Environment allowlist

The `app` service receives only the variables listed in its `environment:`. The client passes
`vega.env` and its `-e` values to the Vault container; compose picks from them.

| Kind | Variables |
| --- | --- |
| Fixed literals | `NODE_ENV=production`, `STAGE=production`, `PORT=8080`, `VEGA_MYSQL_HOST=mysql`, `VEGA_MYSQL_PORT=3306`, `VEGA_MYSQL_NAME=vega`, `VEGA_MYSQL_USER=vega`, `VEGA_USER_APPROVAL_REQUIRED=false` |
| Required (compose `${VAR:?}`, no default) | `VEGA_SECRET_KEY`, `VEGA_MYSQL_PASSWORD` |
| Passed only when set | `FRONTEND_BASE_URL`, `VEGA_COOKIE_SECURE`, `VEGA_ALLOWED_ORIGINS`, `VEGA_PREVIOUS_SECRET_KEYS`, `VEGA_LOG_LEVEL`, `VEGA_ACCESS_TOKEN_TTL_MS`, the `VEGA_AUTHORIZATION_REQUEST_*`, `VEGA_ACCOUNT_EDIT_*`, `VEGA_PASSWORD_RECOVERY_*` and `*_RETENTION_MS` variables, `VEGA_AUTH_CLEANUP_CRON`, the `VEGA_EMAIL*` and `VEGA_PIDGEY_*` variables |

The `mysql` service receives `MYSQL_DATABASE`, `MYSQL_USER`, and the two generated passwords
(`VEGA_MYSQL_PASSWORD`, `VEGA_MYSQL_ROOT_PASSWORD`).

- A new backend variable never reaches the standalone backend until it is added here. A test
  compares this list with `docs/agents/environment-variables.md`.
- Mail is disabled unless the user sets `VEGA_EMAILS_ENABLED=true` and the matching variables.
  Without mail, password recovery sends nothing.
- `VEGA_ACCESS_TOKEN_TTL_MS` above 20 minutes outlives the proxy's private cache cleanup, as in
  production.

`/vault/.env` holds only the image references (`VEGA_IMAGE`, `TENT_IMAGE`, `MYSQL_IMAGE`),
written at image build. Compose prefers the environment over that file, so the client refuses
these names, and any `COMPOSE_*` name, in `vega.env`.

## Volumes

- The inner `mysql-data` named volume holds `/var/lib/mysql`.
- It lives inside the outer `/var/lib/docker` volume, which the client always names
  (`vault-vega-data`). Without that volume all data is lost with the container; a plain
  `docker run` user must pass `-v <name>:/var/lib/docker`.
- `down` keeps the volume.

## Logs

Every inner service uses `json-file` with `max-size: 10m` and `max-file: 5`. The client gives the
outer container the same limits. There are no log files on the host.

## Failure behaviour

| Situation | Behaviour |
| --- | --- |
| First run | MySQL initializes, then `app` migrates an empty schema. `.json` requests answer `502` until the backend listens. |
| Restart with the volume kept | Only pending migrations run. |
| Failed migration | `app` exits non-zero and is restarted by the policy, failing again. The UI loads, the API answers `502`, `vega logs` shows the error. MySQL schema changes are not transactional, so a migration may be half applied; recovery is a newer release that fixes forward. |
| Older image on newer data | Unsupported. The backend would boot without complaint, so the client refuses it (see [client.md](client.md#data-version-guard)). |
| Backend down | UI loads, API answers `502`. |

## MySQL 8.4 check

Result: **the existing migrations run on MySQL 8.4.11.** No fix is required.

The backend integration suite (which includes the full migration round trip and the migration
registry) was run through `docker-compose` against `mysql:8.4.11`, with an uncommitted override
changing only the `vega_mysql_test` image: 11 suites and 50 tests passed. The production image was
also booted against an empty 8.4.11 database (see
[application.md](application.md#release-image)).

Development and CI stay on MySQL 9.3.0, so the release smoke test is what keeps 8.4 compatibility
checked from now on.

## Alternatives considered

- **MySQL 9.3 as in development**: rejected by #10; starting on the LTS avoids a data migration.
- **A separate copy of the Tent rules**: rejected, since it drifts from production.
- **`env_file` passing the whole environment to the backend**: rejected; the allowlist keeps
  unrelated values out of it.
- **`MYSQL_RANDOM_ROOT_PASSWORD`**: rejected, because MySQL prints the generated password to the
  log.

## Required tests

- A compose test (bats, `docker compose config`) checking the fixed literals, that the required
  variables fail when missing, that no unlisted variable reaches `app`, that only `tent` publishes
  a port, and that every service has log limits.
- A test that every backend variable in `environment-variables.md` is either in the allowlist or
  in an explicit exclusion list.
- Smoke test: health and `/` through Tent, registration and login, restart keeping the data.

## Reference

- [Kerghan inner stack](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone/inner-stack.md)
- [Kerghan compose file](https://github.com/darthjee/kerghan/blob/main/standalone/vault/docker-compose.yml)
- [Vault as a base image](https://github.com/darthjee/vault)
- [vega production proxy rules](https://github.com/darthjee/vega/tree/main/proxy/prod_configuration)
