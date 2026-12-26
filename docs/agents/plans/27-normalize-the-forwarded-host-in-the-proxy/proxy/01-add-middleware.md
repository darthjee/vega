# Add the middleware
Add `Tent\Middlewares\ForwardedHostMiddleware`, following the shape of `SetClientIpMiddleware` and `AuthorizationCacheGuardMiddleware` (no attributes, `build()` returns a new instance). `processRequest` does two things, comparing names case-insensitively:

1. Removes every `X-Forwarded-Host` header.
2. If any header is named `Host` in some casing, leaves exactly one, named `Host`. Its value is that of the exact `Host` if present, otherwise of the first casing in order. With no `Host` at all, none is added.

Every other header is untouched, including `X-Forwarded-Proto` and `X_Forwarded_Host`. Cast header names to string before comparing, since PHP turns numeric array keys into integers. Nothing is logged.

Specs cover: all-lower, all-upper, canonical and mixed casings of both headers; several casings at once; both orderings for the chosen `Host` value; a missing `Host`; an empty value; untouched headers; and `build()`.

Relies on: [application.md forwarded host](../../../specs/standalone-distribution/application.md#forwarded-host)

## Files to Change
- `proxy/extension/lib/middlewares/ForwardedHostMiddleware.php` — new middleware.
- `proxy/extension/loader.php` — `require_once` it.
- `proxy/extension/tests/middlewares/ForwardedHostMiddlewareTest.php` — new specs.
