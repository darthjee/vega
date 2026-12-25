# Plan: Report name and version in the health endpoint and add VEGA_COOKIE_SECURE

Issue: [26-report-name-and-version-in-the-health-endpoint-and-add-vega-cookie-secure.md](../../issues/26-report-name-and-version-in-the-health-endpoint-and-add-vega-cookie-secure.md)

## Overview
`GET /health.json` reports the application name and version, and `VEGA_COOKIE_SECURE` controls the `Secure` attribute of the `access_token` cookie.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

See [backend.md](backend.md) for the code plan.

## Documentation (architect)
Outside `backend/`, so the architect makes these after the code:

- `docs/agents/environment-variables.md`: add the `VEGA_COOKIE_SECURE` row (optional; `true` by default, `false`, `loopback`); fix the `NODE_ENV` row, which says the cookie is always `Secure`. Leave `.env.dev.sample` unchanged and say so in the row.
- `docs/agents/architecture/security/csrf.md`: qualify both "always `Secure`" statements.
- `docs/agents/architecture/backend/guards.md`: update the `/health.json` body.
- `docs/agents/architecture/backend/source-layout.md`: add the new source files.

Do not fold or edit the spec.

## Review
Run the `security` agent on the backend diff before the pull request is ready.
