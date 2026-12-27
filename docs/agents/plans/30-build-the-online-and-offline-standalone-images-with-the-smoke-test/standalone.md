# standalone Plan: Build the online and offline standalone images, with the smoke test

Main plan: [plan.md](plan.md)

## Shared contracts

**Image names (local builds).** `darthjee/dev_vega-standalone:<v>` and
`darthjee/dev_vega-standalone:<v>-offline`, so a local build never shadows the published release.
`<v>` is the `version` of `backend/package.json`. The inner application image is
`darthjee/vega:<v>` (plain tag).

**`/vault` layout** (built by infra, read by standalone):
- `/vault/docker-compose.yml`, `/vault/tent/configuration/` from `standalone/vault/`
- `/vault/tent/rules/` from `proxy/prod_configuration/rules/`
- `/vault/tent/extension/` from `proxy/extension/loader.php` and `lib/`
- `/vault/tent/static/` from the frontend build
- `/vault/.env` with exactly `VEGA_IMAGE`, `MYSQL_IMAGE`, `TENT_IMAGE`. Online: the `images`
  references for `mysql` and `tent`, and `darthjee/vega:<v>` (with `@sha256:...` only when a
  release passes it). Offline: the same without any digest.
- `/vault/images/{vega,mysql,tent}.tar` (offline only), with `COMPOSE_UP_ARGS="--pull never"`.

**Smoke test command** (written by standalone, called by infra and later by #32):

```
standalone/scripts/smoke_test.sh <image> <online|offline> [--static-only]
```

Optional environment: `SMOKE_VERSION` (default: `backend/package.json`), `SMOKE_PRELOAD_DIR`
(host folder of tarballs mounted at `/vault/images`, online boot only). Exit `0` on success.
It needs only `docker`, `openssl` and bash 3.2 on the host.

**`make standalone-smoke`** runs `bin/build_standalone.sh`, then the smoke test on the online
image with `--static-only`, then the full smoke test on the offline image.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:f577fb278589a738917dfd6b4a2f1371942e70893c9965edc7e2370ec8ae6caf`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Static checks
Create `standalone/scripts/smoke_test.sh` (bash 3.2) with the argument handling of the contract.
The static checks run for both variants:

- `/vault/.env` holds only the three image variables, matching `images` (full references online,
  plain tags offline; `VEGA_IMAGE` is `darthjee/vega:<v>`, digest optional online).
- No other env file under `/vault`.
- No secret in the image `Env` or in `docker history --no-trunc`, for the standalone image and for
  the local `darthjee/vega:<v>` when present.

Relies on: [images.md#required-tests](../../specs/standalone-distribution/images.md#required-tests)

### Step 2 — Boot checks
- Run with `--privileged`, a named volume on `/var/lib/docker`, generated secrets,
  `VEGA_COOKIE_SECURE=loopback` and `FRONTEND_BASE_URL=http://127.0.0.1`. Offline uses an
  `--internal` network; online may use `SMOKE_PRELOAD_DIR`.
- Names of container, volume and network are unique per run; a trap removes them. Never touch
  `vault-vega` or `vault-vega-data`.
- Wait for `/health.json` with a deadline (10 minutes); fail at once if the container stopped;
  print its last logs on any failure.
- HTTP through `docker exec` and BusyBox `wget` on `http://127.0.0.1`: health body (`"app":"vega"`,
  version), `/`, registration and login with `Origin: http://127.0.0.1`. The `access_token`
  `Set-Cookie` (read with `-S`) has no `Secure`.
- Before registering, `auth_users` is empty (`docker exec <c> docker compose exec -T mysql ...`,
  password passed through `MYSQL_PWD`, never printed).
- Restart: `docker stop -t 60`, remove, run again with the same volume, log in again.
- Offline: no default route, an outside request fails, `COMPOSE_UP_ARGS` holds `--pull never`,
  and each inner image exists in the inner daemon by its plain tag.

Relies on: [releases.md#smoke-test](../../specs/standalone-distribution/releases.md#smoke-test), [security.md#secrets](../../specs/standalone-distribution/security.md#secrets)

## Files to Change
- `standalone/scripts/smoke_test.sh` — new, executable

## Notes
- `make standalone-smoke` and the images come from `infra`.
- The test asserting the Vault version matches `standalone/install.sh` belongs to #31.
