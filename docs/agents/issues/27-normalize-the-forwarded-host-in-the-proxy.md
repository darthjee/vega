# Issue: Normalize the forwarded host in the proxy

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
Add a proxy extension middleware that normalizes `Host` and `X-Forwarded-Host` on `.json` requests before Tent's header rename, in both the development and production backend rules.

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [application.md forwarded host](docs/agents/specs/standalone-distribution/application.md#forwarded-host)

## Problem
Tent's `default_proxy` moves the client's `Host` to `X-Forwarded-Host` and sets `Host` to the upstream (`app:8080` in standalone, `backend:8080` in development). The rename matches `Host` case-sensitively and only overwrites the exact `X-Forwarded-Host` name. A probe of `darthjee/tent:1.5.0` with a `default_proxy` rule showed what reaches the upstream today:

| Client sends | Upstream receives |
| --- | --- |
| `Host: pub.test` | `Host: <upstream>`, `X-Forwarded-Host: pub.test` |
| `host: pub.test` | `Host: pub.test`, no `X-Forwarded-Host` |
| `host: pub.test`, `X-Forwarded-Host: localhost` | `Host: pub.test`, `X-Forwarded-Host: localhost` (spoofed) |
| `Host: pub.test`, `x-forwarded-host: localhost` | both `x-forwarded-host: localhost` and `X-Forwarded-Host: pub.test` |

The backend reads `X-Forwarded-Host` (falling back to `Host`) only when `VEGA_COOKIE_SECURE=loopback` (`backend/src/auth/cookie-secure.ts`). The default, used in production, never looks at it.

Neither `proxy/prod_configuration/rules/backend.php` nor `proxy/dev_configuration/rules/backend.php` has a forwarded-host middleware today.

## Expected Behavior
- A client `X-Forwarded-Host`, in any casing, never reaches the backend; only the one Tent builds from `Host` does. A value set by a proxy in front of Tent is discarded too.
- `Host` in any casing behaves like the canonical one: the backend gets the upstream in `Host` and the client's host in `X-Forwarded-Host`.
- `X-Forwarded-Proto` and every other header are left as received.
- A request with `Host` and no `X-Forwarded-Host` reaches the backend exactly as today.

Edge cases:

- Under the shipped Apache image, repeated headers that differ only in casing are already merged into one entry (first casing, comma-joined values), and two `Host` headers are rejected with `400`. The middleware must still handle several casings in its input: it keeps the value of the exact `Host` if present, otherwise of the first casing found.
- A request with no `Host` (HTTP/1.0) gets none from this middleware; any client `X-Forwarded-Host` is still removed.
- Look-alike names with underscores (`X_Forwarded_Host`) are different headers and are not touched.
- The cache is unaffected: entries are keyed by the server's `HTTP_HOST`, the query and the `access_token` cookie, not by the headers this middleware edits.

Backward compatibility: the only visible change is for a client sending `Host` in another casing. It only affects `OriginGuard`'s fallback for a browser without `Sec-Fetch-Site` whose origin is not in the trusted list, which already fails for canonical requests. Nothing changes in production with `VEGA_COOKIE_SECURE` unset.

## Solution
- Add the middleware in `proxy/extension/lib/middlewares/`, required by `proxy/extension/loader.php`, which:
  - removes every casing of a client `X-Forwarded-Host`;
  - replaces every casing of `Host` with a single header named exactly `Host`.
- Wire it first in `prependMiddlewares` of the `.json` rule in both `rules/backend.php` files, so it runs before the header rename. The two files stay identical apart from the host. Keep every existing middleware.
- Document it in the rule files' header comment.
- Correct `docs/agents/architecture/security/csrf.md`: it says `default_proxy` forwards `Host` to the backend intact, but Tent renames it to `X-Forwarded-Host`, so `OriginGuard`'s "host equals `Host`" fallback does not match behind Tent.

Out of scope: backend changes (including `OriginGuard` and the cookie rule), the frontend and redirect rules, and the standalone Tent configuration.

Dependencies: none. The API token work that shares both `rules/backend.php` files is already merged, so this issue keeps its middlewares.

### Acceptance criteria
- PHPUnit specs for the middleware cover every casing of both headers (all-lower, all-upper, canonical, mixed, several at once), the value chosen for `Host`, a missing `Host`, and that other headers, `X-Forwarded-Proto` included, are untouched.
- PHPUnit specs cover the rule wiring in dev and prod: the built middleware order (the new one before `RenameHeaderMiddleware`), parity of the two rules, and the headers the upstream client receives for the four cases in the table above.
- `docker-compose run --rm proxy_tests` and `docker-compose run --rm proxy_lint` pass.
- The pull request gets a security review, as the spec requires for proxy rule changes.

## Benefits
The backend receives one trustworthy browser-facing host, which the `loopback` cookie mode of the standalone distribution depends on, with no change to production behaviour.
