# Backend Plan: Report name and version in the health endpoint and add VEGA_COOKIE_SECURE

Main plan: [plan.md](plan.md)

## Overview
Two independent changes: the liveness body, and a per-request decision for the cookie's `Secure` attribute.

## Context
`HealthController#check` returns `{ status: 'ok' }`. `auth-response.ts` hardcodes `secure: true`, and `AuthController#logout` calls `clearCookie` with no options.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Health body
- Add `health/app-version.ts`: an `APP_VERSION` injection token and a reader of the `version` in `package.json`, resolved from `process.cwd()` (path overridable for specs). Throw when the file is missing or `version` is missing or blank. Do not use `import.meta.url` (breaks under Jest) or a JSON import (outside `rootDir`).
- Register the factory provider in `app.module.ts`, so it is read once at boot.
- Inject the version into `HealthService` and add a method returning `{ status: 'ok', app: 'vega', version }`; `HealthController#check` only returns it. Keep `@Public()` and the `never` cache policy; leave readiness unchanged.
- Specs: reader (success and failures), service, and the HTTP route (three fields, version equal to `backend/package.json`, never-cached headers). Update the constructors and the exact-body assertions.

Relies on: [application.md health endpoint](../../specs/standalone-distribution/application.md#health-endpoint)

### Step 2 — Cookie `Secure` decision
- Add a pure function in `auth/` taking the setting and the raw request headers:
  - setting exactly `false`: not `Secure`; exactly `loopback`: apply the rule below; anything else: `Secure`.
  - host is `x-forwarded-host`, or `host` only when that header is absent (present but empty does not fall back).
  - loopback is `localhost` (any case), a dotted-quad in `127.0.0.0/8` without zero padding, or `[::1]`, with an optional `:<digits>` port up to 65535. Anything else, including commas and `localhost.`, is not.
  - not `Secure` only when the host is loopback and no comma-separated `x-forwarded-proto` entry, trimmed and lower-cased, equals `https`.
- Add `CookieSecureConfig`, built once from `ConfigService` (`VEGA_COOKIE_SECURE`) by a factory provider in `AuthModule`, like `UserApprovalConfig`, with `isSecure(headers)`. Never use `req.hostname`.
- Inject it into `AuthController` and `AuthorizationRequestController`; pass it to `respondWithSession`, which reads `res.req.headers`.
- `logout` passes `{ httpOnly: true, secure, sameSite: 'strict' }` to `clearCookie`.
- Specs: unit specs for every table row and host form in the issue; e2e specs for login, the approved device-authorization poll and logout under `loopback` and `false` (use `configOverrides`), plus the unset default on logout. Update the `AuthController` unit spec (constructor, response mock needs `req.headers`, `clearCookie` arguments). The login e2e spec keeps asserting `Secure` with the variable unset.

Relies on: [application.md cookie setting](../../specs/standalone-distribution/application.md#cookie-setting), [security.md cookie mode](../../specs/standalone-distribution/security.md#cookie-mode-and-host-trust)

## Files to Change
- `backend/src/health/app-version.ts` — new: token and reader
- `backend/src/health/health.service.ts`, `health.controller.ts` — liveness body
- `backend/src/app.module.ts` — version provider
- `backend/src/auth/cookie-secure.ts` (rule), `cookie-secure.config.ts` — new
- `backend/src/auth/auth.module.ts`, `auth-response.ts`, `auth.controller.ts`, `authorization-request.controller.ts` — use the decision
- `backend/tests/health/`, `backend/tests/auth/` — specs above

## CI Checks
- `backend`: `docker-compose run --rm vega_tests yarn coverage` (CI job: `backend_tests`)
- `backend`: `docker-compose run --rm vega_tests yarn lint` (CI job: `backend_checks`)
- `backend`: `docker-compose run --rm vega_tests yarn build`

## Notes
- Forwarded-host normalization is a separate proxy issue (#27) and is not needed here.
