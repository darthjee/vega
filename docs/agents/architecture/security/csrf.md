# CSRF

vega authenticates browsers with a cookie (`access_token`, read only by `JwtGuard` in
`backend/src/core/jwt.guard.ts`), and browsers attach cookies automatically. That makes
Cross-Site Request Forgery a real threat, so vega protects against it on purpose, in layers.
The proxy's [per-caller cache](./per-caller-cache.md) keys entries on that cookie; this is
**not** an anti-CSRF mechanism.

## Layers

1. **`SameSite=Strict` cookie**: `access_token` is `httpOnly` + `SameSite=Strict`, and `Secure`
   unless `VEGA_COOKIE_SECURE` relaxes it (see
   [environment variables](../../environment-variables.md)). It is set in
   `backend/src/auth/auth-response.ts`, and the default is locked in by the login e2e spec.
   Browsers never send it on a cross-site request, so a forged request from another site arrives
   unauthenticated.
2. **Credentialed CORS allowlist**: CORS is off (same-origin only) unless
   `VEGA_ALLOWED_ORIGINS` or, as a fallback, `FRONTEND_BASE_URL` is set
   (`backend/src/core/cors-config.ts`). This stops other sites from *reading* responses. It does
   not stop a request from being *sent*: a plain HTML form `POST` needs no preflight, and Nest's
   default body parsers accept `application/x-www-form-urlencoded`.
3. **`OriginGuard`**: `backend/src/core/origin.guard.ts` is the first global `APP_GUARD`, ahead
   of `JwtGuard`. It rejects every cross-site `POST`/`PUT`/`PATCH`/`DELETE` with `403`, whether
   the route is authenticated or not. It trusts exactly the origins CORS trusts: the list
   resolved by `buildCorsOptions`, so there is one source of truth. Under the dev-only `*`
   allowlist it trusts any origin, the same as CORS. Because it runs before `JwtGuard`, a forged
   request to an authenticated route gets `403`, not `401`.

`OriginGuard`'s decision table (safe methods `GET`/`HEAD`/`OPTIONS` always pass, so CORS
preflights keep working):

| `Sec-Fetch-Site` | `Origin` | Result |
|---|---|---|
| `same-origin` or `none` | any | allow |
| `same-site` or `cross-site` | in trusted origins | allow |
| `same-site` or `cross-site` | absent or untrusted | **403** |
| absent | absent | allow (non-browser client) |
| absent | trusted, or its host equals the browser-facing host | allow (no `Sec-Fetch-Site`) |
| absent | any other value | **403** |

Edge cases, decided in the implementation (`isCrossSiteRequestAllowed` in the same file):

- An unrecognized `Sec-Fetch-Site` value is treated like `cross-site`, so it needs a trusted
  `Origin`.
- The browser-facing host is `X-Forwarded-Host`, or `Host` when that header is absent
  (`backend/src/core/browser-host.ts`, the same rule `VEGA_COOKIE_SECURE=loopback` uses). When
  `X-Forwarded-Host` is present, `Host` is not consulted, even if the value is empty. The value
  is compared whole, so a comma-separated or malformed one matches no origin.
- An unparseable `Origin`, including the literal `null` (sandboxed iframes, some redirects), is
  never trusted, even under the dev-only `*` allowlist.
- The method check ignores case. If a header is repeated, only its first value is used. The
  host comparison includes the port.

The frontend and the API share one origin through Tent (`*.json` goes to the backend), so the
app's own requests are `same-origin`. `Origin` and `Sec-Fetch-Site` reach the backend intact, but
`Host` does not: Tent's `default_proxy` handler replaces it with the upstream's and moves the
client's value to `X-Forwarded-Host` (recheck on a Tent upgrade), which is why the guard reads
that header first. Browsers send `Sec-Fetch-Site` only to secure contexts (HTTPS or loopback), so
this fallback is what lets same-origin writes pass over plain HTTP on a LAN address.

A web page cannot forge `X-Forwarded-Host`: a form cannot set headers, and a cross-origin `fetch`
with a custom header needs a CORS preflight, which untrusted origins fail. Tent also drops a
client-sent value (see [proxy](../proxy.md)). A non-browser client can forge it, but it can
already omit `Origin` and pass. A reverse proxy in front of Tent that preserves `Host` works
through the fallback; one that rewrites `Host` still needs the trusted origin.

**Any future proxy rule or middleware on `*.json` must keep forwarding `Origin` and
`Sec-Fetch-Site`, and `X-Forwarded-Host` must stay trustworthy.** If one strips or rewrites them, `OriginGuard` either fails closed (`403` on
legitimate requests) or open.

## Cookie `Secure` and the `Host` rewrite

`VEGA_COOKIE_SECURE` (values in [environment variables](../../environment-variables.md)) decides
per request, when the `access_token` cookie is set and when it is cleared, whether it carries
`Secure`. The `loopback` value drops it only for a loopback browser-facing host with no `https`
entry in `X-Forwarded-Proto`. Since Tent [rewrites `Host`](../proxy.md#forwarded-host), that host
is read from `X-Forwarded-Host`; a rule reading `Host` alone would never match behind the proxy.
The [standalone distribution](../../standalone/security.md#cookie-mode-and-host-trust) relies on
this and states why it is safe and which risk is accepted.

Specs cover every value of the setting, loopback and non-loopback host forms,
`X-Forwarded-Proto: https`, the `Host` fallback and clearing on logout.

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.

## Unauthenticated routes (login CSRF)

`SameSite` can't help routes that need no cookie: `login.json`, `register.json`, `recover.json`,
`reset-password.json`, `refresh.json`, `status.json` and the device-authorization `create`/`poll`
routes. On those routes the threat is *login CSRF*: a forged form logs the victim into the
attacker's account, or triggers recovery emails. `OriginGuard` covers these routes too, because
it applies to every mutating method regardless of `@Public()`.

## Why requests with neither header are allowed

CSRF is a browser-only attack, and every current browser sends `Sec-Fetch-Site` and/or `Origin`
on a mutating request. A request with neither comes from a non-browser client: the CLI
device-authorization flow, curl, the Navi cache warmer, or the backend's own supertest e2e
specs. Rejecting those would break legitimate tooling without stopping any browser-borne
attack.

## Accepted residual risk

- **Same-site or allowlisted attackers**: an origin in `VEGA_ALLOWED_ORIGINS` is fully
  trusted. A compromised allowlisted origin can forge requests, so keep the allowlist minimal.
  Never use `*` outside development (boot already refuses it when `NODE_ENV=production`).
- **Browsers that send neither header**: very old browsers fall into the "non-browser" row and
  rely on `SameSite=Strict` alone. That still covers the authenticated routes; only the
  unauthenticated ones are exposed there.
- **DNS rebinding on the host fallback**: without `Sec-Fetch-Site`, a rebound name pointing at a
  LAN install sends a matching `Origin` and host, so it passes the guard. Cookies are bound to
  the real host name and are not sent, so only the unauthenticated routes are exposed. Likewise,
  the comparison ignores the scheme.
- **Proxy cache cleanup before rejection**: the `*.json` rule runs Tent's
  `CacheCleanupMiddleware` before the request reaches the backend, so a forged mutating request
  can still clear the proxy cache folders it targets (`collection`, `entity`) even though
  `OriginGuard` then rejects it with `403`. The effect is only cache churn: no data changes and
  nothing leaks. The cached entries are mostly cheap per-caller reads (see
  [API Caching](../caching.md)). A rejected write triggers no `X-Cache-Invalidate`.
  This is accepted for now; revisit it if the cache starts carrying expensive shared data.
- **Form-encoded bodies**: Nest's default `urlencoded` parser stays enabled. With `OriginGuard`
  in place, a cross-site form never reaches a handler, so this is harmless.

## Rules for future changes

- **No state change over `GET`** (or `HEAD`/`OPTIONS`). Those methods skip `OriginGuard`. Today
  the only `GET` routes are the public `/health.json` and `/ready.json` probes; `/ready.json`
  exposes only per-check `up`/`down` states, never error details.
- **Don't relax the cookie**: `access_token` stays `httpOnly` + `SameSite=Strict`, and `Secure`
  by default. The only relaxation of `Secure` is the `VEGA_COOKIE_SECURE` setting.
- **Don't bypass `OriginGuard`**: new mutating routes get it automatically as a global guard.
  Don't add an opt-out, and don't register another guard ahead of it that short-circuits.
- **Header-based auth needs its own review**: an `Authorization: Bearer` flow isn't sent
  automatically by browsers, so it changes the CSRF analysis. It also must not be added
  alongside the cookie without a security review.
- **Allowlist changes are trust changes**: `VEGA_ALLOWED_ORIGINS`/`FRONTEND_BASE_URL` define
  both CORS and CSRF trust (see `docs/agents/environment-variables.md`).
