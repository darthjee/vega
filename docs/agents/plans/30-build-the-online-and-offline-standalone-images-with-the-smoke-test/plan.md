# Plan: Build the online and offline standalone images, with the smoke test

Issue: [30-build-the-online-and-offline-standalone-images-with-the-smoke-test.md](../../issues/30-build-the-online-and-offline-standalone-images-with-the-smoke-test.md)

## Overview
Add the online and offline `vega-standalone` images, a build script the release jobs of #32 can
reuse, and a smoke test run through `make standalone-smoke`. amd64 is proven by one green run of a
temporary CI job.
Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:f577fb278589a738917dfd6b4a2f1371942e70893c9965edc7e2370ec8ae6caf`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [infra](infra.md)
- [standalone](standalone.md)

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
