# Standalone — Inner stack

Part of the [standalone distribution](../standalone.md). `standalone/vault/` is copied to
`/vault` in the standalone image, where Vault runs `docker compose up`.

## Services

| Service | Image | Role |
|---------|-------|------|
| `mysql` | `mysql:8.4.11` | Database. Health check: `mysqladmin ping` over TCP, interval 5s, timeout 5s, 20 retries, `start_period` 120s |
| `app` | `darthjee/vega:<v>` | Backend on port `8080`. Waits for `mysql` to be healthy |
| `tent` | `darthjee/tent` | The only published port (`80:80`). Serves the built frontend and proxies `.json`. Depends on `app`, without a health condition |

All three use `restart: unless-stopped`. There is no Vite, Navi, phpMyAdmin or log collector, and
no service mounts the Docker socket.

## Proxy configuration

Mounted read-only into `tent`:

| Container path | Source |
|----------------|--------|
| `/var/www/html/configuration/rules/` | `proxy/prod_configuration/rules/`, copied at image build |
| `/var/www/html/configuration/configure.php`, `locals.php` | committed in `standalone/vault/tent/configuration/` |
| `/var/www/html/extension/` | `proxy/extension/loader.php` and `lib/`, copied at image build |
| `/var/www/html/static/` | the frontend build |

`locals.php` holds `$backendHost = 'http://app:8080/'`, `$staticRoot = '/var/www/html'` and
`$cacheFolder = './cache'`, and no secret. `configure.php` loads the rules in the production order
(frontend, backend, redirects). The API cache lives inside the `tent` container and is discarded
with it.

## Environment allowlist

`app` receives only the variables listed in its `environment:`. The client passes `vega.env` and
its `-e` values to the Vault container, and compose picks from them.

| Kind | Variables |
|------|-----------|
| Fixed literals | `NODE_ENV=production`, `STAGE=production`, `PORT=8080`, `VEGA_MYSQL_HOST=mysql`, `VEGA_MYSQL_PORT=3306`, `VEGA_MYSQL_NAME=vega`, `VEGA_MYSQL_USER=vega`, `VEGA_USER_APPROVAL_REQUIRED=false` |
| Required (`${VAR:?}`, no default) | `VEGA_SECRET_KEY`, `VEGA_MYSQL_PASSWORD` |
| Passed only when set | `FRONTEND_BASE_URL`, `VEGA_COOKIE_SECURE`, `VEGA_ALLOWED_ORIGINS`, `VEGA_PREVIOUS_SECRET_KEYS`, `VEGA_LOG_LEVEL`, `VEGA_ACCESS_TOKEN_TTL_MS`, the `VEGA_AUTHORIZATION_REQUEST_*`, `VEGA_ACCOUNT_EDIT_*`, `VEGA_PASSWORD_RECOVERY_*` and `*_RETENTION_MS` variables, `VEGA_AUTH_CLEANUP_CRON`, the `VEGA_EMAIL*` and `VEGA_PIDGEY_*` variables |

`mysql` receives `MYSQL_DATABASE`, `MYSQL_USER` and the two generated passwords
(`VEGA_MYSQL_PASSWORD`, `VEGA_MYSQL_ROOT_PASSWORD`, both required).

- A new backend variable reaches the standalone backend only once it is added here. A test
  compares the list with section 1 of [environment variables](../environment-variables.md),
  excluding `VEGA_MYSQL_HOST_PORT`, `VEGA_TEST_MYSQL_*` and `VEGA_DEMO_PASSWORD`.
- Mail is disabled unless the user sets `VEGA_EMAILS_ENABLED=true` and the matching variables.
  Without mail, password recovery sends nothing.
- A `VEGA_ACCESS_TOKEN_TTL_MS` above 20 minutes outlives the proxy's private cache cleanup, as in
  production.

`/vault/.env` holds only the image references (`VEGA_IMAGE`, `TENT_IMAGE`, `MYSQL_IMAGE`, all
required), written at image build. Compose prefers the environment over that file, so the client
refuses these names, and any `COMPOSE_*` name, in `vega.env`.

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
|-----------|-----------|
| First run | MySQL initializes, then `app` migrates an empty schema. `.json` requests answer `502` until the backend listens |
| Restart with the volume kept | Only pending migrations run |
| Failed migration | `app` exits non-zero and is restarted by the policy, failing again. The UI loads, the API answers `502`, `vega logs` shows the error. MySQL schema changes are not transactional, so a migration may be half applied; recovery is a newer release that fixes forward |
| Older image on newer data | Unsupported. The backend would boot without complaint, so the client refuses it (see [data version guard](client.md#data-version-guard)) |
| Backend down | The UI loads, the API answers `502` |

## MySQL version

The distribution runs MySQL 8.4 LTS, on which the backend migrations work. Development and CI
use MySQL 9.3.0, so the release [smoke test](../architecture/infra/releases.md#smoke-test) is
what keeps 8.4 compatibility checked.

## Required tests

See [testing](testing.md#inner-stack).

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
