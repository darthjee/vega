# Add the inner compose stack
`standalone/vault/docker-compose.yml` with `mysql`, `app` and `tent`:

- Images: `${MYSQL_IMAGE:?}`, `${VEGA_IMAGE:?}`, `${TENT_IMAGE:?}`. The `.env` holding them is
  written at image build, not committed.
- All: `restart: unless-stopped`; logging `json-file`, `max-size: 10m`, `max-file: "5"`. No
  Docker socket. Only `tent` has `ports` (`80:80`).
- `mysql`: `MYSQL_DATABASE=vega`, `MYSQL_USER=vega`,
  `MYSQL_PASSWORD=${VEGA_MYSQL_PASSWORD:?}`,
  `MYSQL_ROOT_PASSWORD=${VEGA_MYSQL_ROOT_PASSWORD:?}`; volume `mysql-data:/var/lib/mysql`;
  health check `mysqladmin ping` over TCP (`-h 127.0.0.1`), `start_period: 120s`.
- `app`: waits for `mysql` `service_healthy`; no `env_file`. `environment` in list form:
  the fixed literals; `VEGA_SECRET_KEY` and `VEGA_MYSQL_PASSWORD` with `:?`; every
  "passed only when set" variable as a bare name. Expand the spec's wildcards into one line per
  variable, from `docs/agents/environment-variables.md`.
- `tent`: read-only mounts `./tent/rules`, `./tent/configuration/configure.php`,
  `./tent/configuration/locals.php`, `./tent/extension` and `./tent/static` to the container
  paths in the spec. `rules`, `extension` and `static` are filled at image build and are not
  committed here. The cache stays inside the container.

`configure.php` mirrors `proxy/prod_configuration/configure.php` (frontend, backend,
redirects). `locals.php` sets `$backendHost = 'http://app:8080/'`,
`$staticRoot = '/var/www/html'`, `$cacheFolder = './cache'`, with no secret.
Relies on: [inner-stack.md](../../../specs/standalone-distribution/inner-stack.md), [security.md](../../../specs/standalone-distribution/security.md)

## Files to Change
- `standalone/vault/docker-compose.yml` — new
- `standalone/vault/tent/configuration/configure.php` — new
- `standalone/vault/tent/configuration/locals.php` — new
