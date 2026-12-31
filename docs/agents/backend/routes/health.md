# Health routes

`/health.json` and `/ready.json`, served by `backend/src/health/`. Both are `@Public()` and in the
`never` [cache class](../../architecture/caching.md), so a probe always reaches the backend.

## GET /health.json

The liveness probe. It touches no dependency and answers `200`:

```json
{ "status": "ok", "app": "vega", "version": "1.2.3" }
```

- `app` is the literal `vega`.
- `version` is the `version` of `backend/package.json`, which `scripts/bump_version.sh` writes. It
  is read once at boot and injected into the health service; a missing or blank value fails the
  boot.
- A release fails when the git tag and `backend/package.json` disagree (see
  [releases](../../architecture/infra/releases.md)), so a released image reports its own tag.
- The endpoint is public, so the application name and version are visible to anyone who reaches
  it (see [standalone security](../../standalone/security.md#information-exposure)).

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.

## GET /ready.json

The readiness probe. It runs `SELECT 1` on the database and answers `200` with
`{ "status": "ok", "checks": { "database": "up" } }`, or `503` with `"status": "error"` and
`"database": "down"`. Failures are logged, never returned. SMTP is not checked.

## Required tests

Unit and e2e specs cover the three liveness fields, the version matching `package.json` and the
never-cached headers.
