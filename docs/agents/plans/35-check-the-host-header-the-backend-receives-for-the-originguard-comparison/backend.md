# Backend Plan: Check the Host header the backend receives for the OriginGuard comparison

Main plan: [plan.md](plan.md)

## Overview
Share the browser-facing host rule already used by the cookie logic, use it in `OriginGuard`, and update the docs.

## Context
Behind Tent the backend receives `Host: backend:8080` and the browser's host in `X-Forwarded-Host`, so the guard's same-host fallback (no `Sec-Fetch-Site`) never matches. No proxy change is needed: `ForwardedHostMiddleware` already removes a client `X-Forwarded-Host`.

## Implementation Steps

### Step 1 — Shared host rule in the guard
- Add `backend/src/core/browser-host.ts` exporting `browserHost(headers: IncomingHttpHeaders): string | string[] | undefined`, returning `headers['x-forwarded-host'] ?? headers.host`. An empty `X-Forwarded-Host` does not fall back to `Host`. Move the existing private function and its comment out of `cookie-secure.ts` and import it there.
- In `OriginGuard.canActivate`, pass `browserHost(request.headers)` as `host`, turning a non-string value into `undefined`. Do not use `req.hostname`. `isCrossSiteRequestAllowed` keeps its decision table and comparison.
- Update the JSDoc of `OriginCheckRequest`, the guard and `isSameHost`, which name the `Host` header.
- Specs:
  - `tests/core/browser-host.spec.ts`: `X-Forwarded-Host` preferred, `Host` fallback, empty value kept, neither header.
  - `tests/core/origin.guard.spec.ts`: through `canActivate`, `X-Forwarded-Host` match (with `Host: backend:8080`) and mismatch, `Host` matching but `X-Forwarded-Host` not (rejected), empty and comma-separated values.
  - `tests/auth/auth.controller.csrf.e2e-spec.ts`: without `Sec-Fetch-Site`, `POST /auth/login.json` with `Host: backend:8080` and a matching `X-Forwarded-Host` and `Origin` passes; a foreign `Origin` gets `403`.
  - The existing cookie specs pass unchanged.

### Step 2 — Documentation
These files are outside `backend/`, so the `architect` edits them.
- `docs/agents/architecture/security/csrf.md`: decision table row and the `Host` edge case name the browser-facing host; rewrite the paragraph saying the fallback does not match behind Tent. Keep the rule about proxy rules on `*.json`, adding that `X-Forwarded-Host` must stay trustworthy.
- `docs/agents/architecture/backend/guards.md`: name the headers the guard reads.
- `docs/agents/architecture/backend/source-layout.md`: list `core/browser-host.ts`.
- `docs/agents/specs/standalone-distribution/application.md` (the "Forwarded host" paragraph about `OriginGuard`) and `security.md` ("`OriginGuard` is unchanged"): describe the new behaviour.

## Files to Change
- `backend/src/core/browser-host.ts` — new shared rule
- `backend/src/core/origin.guard.ts` — use it
- `backend/src/auth/cookie-secure.ts` — use it
- `backend/tests/core/browser-host.spec.ts` — new
- `backend/tests/core/origin.guard.spec.ts` — new cases
- `backend/tests/auth/auth.controller.csrf.e2e-spec.ts` — new cases
- `docs/agents/architecture/security/csrf.md`, `docs/agents/architecture/backend/guards.md`, `docs/agents/architecture/backend/source-layout.md` — describe the behaviour
- `docs/agents/specs/standalone-distribution/application.md`, `security.md` — remove outdated statements

## CI Checks
- `backend`: `docker-compose run --rm vega_tests yarn coverage` (CI job: `backend_tests`)
- `backend`: `docker-compose run --rm vega_tests yarn lint` (CI job: `backend_checks`)

## Notes
- The change touches CSRF protection: the pull request needs a security review.
