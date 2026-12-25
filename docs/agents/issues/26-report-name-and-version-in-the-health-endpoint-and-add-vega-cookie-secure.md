# Issue: Report name and version in the health endpoint and add VEGA_COOKIE_SECURE

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description

The spec for standalone distribution needs the health probe to identify the application and its version, and needs the session cookie's `Secure` attribute to be configurable. Today `backend/src/health/health.controller.ts` returns only `{ status: 'ok' }`, and `backend/src/auth/auth-response.ts` sets the `access_token` cookie with `secure: true` hardcoded.

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [application.md health endpoint](docs/agents/specs/standalone-distribution/application.md#health-endpoint), [application.md cookie setting](docs/agents/specs/standalone-distribution/application.md#cookie-setting)

### Scope boundaries

- In scope: the `/health.json` body, `VEGA_COOKIE_SECURE` (set and clear), their specs, and the permanent docs that this change would otherwise leave wrong.
- Out of scope: the forwarded-host proxy middleware (#27), the dev image retag (#28), setting the variable in any compose or deploy configuration, `/ready.json`, the release-time check of tag against version, and the spec fold (#16).

### Dependencies

None. Issues #27 and #28 proceed in parallel. The `application.md` forwarded-host and dev-image parts are carried by #27 and #28.

## Expected Behavior

### What to do

- `GET /health.json` answers `{ "status": "ok", "app": "vega", "version": "<version>" }`. `app` is the literal `vega`. `version` is read from `backend/package.json` once at boot and injected into the health code; the controller stays thin. It stays `@Public()`, never cached, and touches no dependency. `GET /ready.json` is unchanged.
- Add `VEGA_COOKIE_SECURE`, read through `ConfigService`. Unset, `true` or an unrecognized value means `Secure`; `false` means never; `loopback` means no `Secure` only when the browser-facing host is loopback (`X-Forwarded-Host`, or `Host` when absent) and `X-Forwarded-Proto` has no `https` entry. Loopback means exactly `localhost`, an IPv4 literal in `127.0.0.0/8`, or `[::1]`, ignoring port and case. A missing, malformed or comma-separated value is not loopback.
- The decision is per request in the auth module and applies to both setting and clearing the cookie. `httpOnly` and `SameSite=Strict` do not change.
- Keep `docs/agents/environment-variables.md` in step with the new variable.

### Edge cases

- `VEGA_COOKIE_SECURE` is matched exactly: `FALSE`, `Loopback` or padded values are unrecognized and therefore mean `Secure`.
- `X-Forwarded-Host` present but empty is malformed, not absent: it does not fall back to `Host`.
- A port, when given, must be digits only and at most 65535; `localhost:` or `localhost:abc` is not loopback.
- Not loopback: `localhost.` (trailing dot), unbracketed `::1`, expanded IPv6 forms, IPv4 with out-of-range or zero-padded octets.
- `X-Forwarded-Proto` is split on commas, trimmed and compared case-insensitively.
- Read the raw request headers, not `req.hostname`, so the result does not depend on Express `trust proxy`.

### Acceptance criteria

- Health unit and e2e specs cover the three fields, the version matching `backend/package.json`, and the never-cached headers.
- Cookie specs cover every row of the table, the loopback forms (`localhost`, `127.x`, `[::1]`, with and without port, upper case), the non-loopback forms (LAN address, domain, `127.0.0.1.evil.test`, comma list), `X-Forwarded-Proto: https`, the `Host` fallback, and clearing on logout.
- The existing login e2e spec still sees `Secure` with the variable unset.
- Backend suites and linters pass through `docker-compose`.
- The implementation pull request gets a security review, as the spec requires for cookie changes.

## Solution

### Version and health body

- Resolve `package.json` from the process working directory (the backend root both under Jest and under `node dist/main.js`). `import.meta.url` does not work under Jest's CommonJS transform, and a JSON import of a file outside `src/` breaks the build's `rootDir`.
- A small reader function is exposed as a factory provider (injection token) registered in `AppModule` next to `HealthService`. A missing file or a missing/blank `version` fails boot; there is no placeholder value.
- `HealthService` receives the version and builds the liveness body; the controller only returns it.

### Cookie `Secure` decision

- A config object in the auth module, built once from `ConfigService` by a factory provider (same pattern as `UserApprovalConfig`), answers "is this request's cookie `Secure`?". The header parsing is a pure function with its own unit specs.
- Both set sites (`respondWithSession`, used by login, register, refresh and the device-authorization poll) and the logout clear use that one answer.
- Logout must pass `httpOnly`, `sameSite: 'strict'` and the computed `secure` to `clearCookie`, which today receives no options.

### Backward compatibility

- The health body keeps `"status":"ok"` and gains two fields. The existing health spec asserts the exact old body and must be updated.
- With the variable unset the login cookie is unchanged. The logout `Set-Cookie` additionally carries `Secure`, `HttpOnly` and `SameSite=Strict`; existing specs that assert `clearCookie('access_token')` must be updated.
- This issue does not depend on #27: the `Host` fallback and `X-Forwarded-Host` reading are complete on the backend side.

### Security considerations

- Every unrecognized, missing or malformed input resolves to `Secure`.
- Forged headers only change the cookie in the forger's own response, and these routes are never cached.
- The version becomes publicly readable through `/health.json`; the spec accepts this.

### Testing strategy

- Health: extend the existing HTTP-route spec and add the service case; compare the version with `backend/package.json` read in the test.
- Cookie: unit specs for the full table and every host form; e2e specs for the wiring (login, the device-authorization poll, logout). The existing login e2e spec stays as the unset-variable guard.

### Documentation

- `docs/agents/environment-variables.md`: add the `VEGA_COOKIE_SECURE` row, and fix the `NODE_ENV` row, which says the cookie is always `Secure`. The variable stays out of `.env.dev.sample` (the default applies).
- `docs/agents/architecture/security/csrf.md`: qualify the two statements that the cookie is always `Secure`.
- `docs/agents/architecture/backend/guards.md`: update the `/health.json` response body.
- `docs/agents/architecture/backend/source-layout.md`: list any new source files it would be expected to show.
