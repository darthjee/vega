# Issue: Check the Host header the backend receives for the OriginGuard comparison

## Description

Found while refining #18.

`OriginGuard` (`backend/src/core/origin.guard.ts`) compares `Origin` with the `Host` header when a state-changing request has no `Sec-Fetch-Site`. Tent's `default_proxy` rewrites `Host`.

## Problem

A browser that sends `Origin` but no `Sec-Fetch-Site` gets a `403` on state-changing requests, login included, unless its origin is in the trusted list. This is not only old browsers: browsers send `Sec-Fetch-*` headers only to secure contexts (HTTPS or loopback), so any browser reaching vega over plain HTTP on a LAN address is in this case.

### Verified behaviour

Checked on `darthjee/tent:1.5.0` with the dev proxy configuration and an echo backend. A request sent with `Host: localhost:3000` reaches the backend as:

- `Host: backend:8080`
- `X-Forwarded-Host: localhost:3000`
- `Origin` unchanged

So the same-host fallback never matches behind the proxy. `docs/agents/architecture/proxy.md` is right, and `docs/agents/architecture/security/csrf.md` was already corrected by #27.

## Expected Behavior

Same-origin state-changing requests through the proxy are accepted without `Sec-Fetch-Site`, and foreign origins still get `403`.

### Edge cases

- Direct backend access without the proxy, with no `X-Forwarded-Host`: falls back to `Host`, as today.
- A user's TLS proxy in front of Tent that preserves `Host` works through the fallback. One that rewrites `Host` still needs the trusted origin.
- A client-sent `X-Forwarded-Host` through Tent is removed by `ForwardedHostMiddleware` (#27).

### Backward compatibility

Behind the proxy, same-origin requests that got `403` are now accepted. Behind the proxy nothing that passed before is rejected. A direct caller that sends an `X-Forwarded-Host` differing from `Host`, an `Origin` matching `Host` and no `Sec-Fetch-Site` would now be rejected.

## Solution

`OriginGuard` compares the `Origin` host with the browser-facing host: `X-Forwarded-Host`, or `Host` when that header is absent. This is the same rule `VEGA_COOKIE_SECURE=loopback` already uses (`backend/src/auth/cookie-secure.ts`).

- Define the rule once, in `backend/src/core`, and use it in both places.
- When `X-Forwarded-Host` is present, `Host` is not consulted, even if the value is empty or malformed.
- The value is compared whole: a comma-separated or otherwise malformed value matches no origin.
- The `Origin` host and the header are compared as today (port included, no other normalisation).
- Read the raw headers, not `req.hostname`, so Express `trust proxy` has no effect.
- The rest of the decision table and the trusted-origin list are unchanged. No proxy change.

### Scope boundaries

- In scope: the host used by the `OriginGuard` fallback, its specs and the docs that describe it.
- Out of scope: the proxy configuration and middleware, CORS, `VEGA_ALLOWED_ORIGINS`/`FRONTEND_BASE_URL` semantics, and the cookie behaviour.

### Alternatives rejected

- **Keep the client's `Host` in the proxy**: the standalone spec already rejects it, and the production backend host needs its own `Host` for routing.
- **Document the limitation and rely on the trusted origins**: leaves plain-HTTP access failing with `403` unless the operator configures the origin.

### Security considerations

- A web page cannot use `X-Forwarded-Host` to forge a request: a form cannot set headers, and a cross-origin `fetch` with a custom header needs a CORS preflight, which untrusted origins fail. This also holds for a backend reachable without Tent.
- A non-browser client can forge the header, but it can already omit `Origin` and pass.
- The implementation pull request needs a security review.

### Testing strategy

- Unit specs of the guard: `X-Forwarded-Host` match and mismatch, `Host` fallback, empty and comma-separated values.
- E2e spec: a `POST` with `Host: backend:8080`, a matching `X-Forwarded-Host` and `Origin`, and no `Sec-Fetch-Site` passes; a foreign `Origin` gets `403`.
- Backend suites and linters through `docker-compose`.

### Documentation

- `docs/agents/architecture/security/csrf.md`: update the decision table and the paragraph saying the fallback does not match behind Tent.
- `docs/agents/architecture/backend/guards.md`: name the headers the guard reads.
- `docs/agents/specs/standalone-distribution/application.md` and `security.md`: replace the statements that the fallback never matches and that `OriginGuard` is unchanged, so the spec fold (#16) does not carry them into the permanent docs.

## Benefits

Login and other writes work over plain HTTP and on older browsers without the operator having to configure a trusted origin.
