# Proxy Plan: Normalize the forwarded host in the proxy

Main plan: [plan.md](plan.md)

## Context
Tent's `default_proxy` renames only the exact `Host` to `X-Forwarded-Host`. A `host` header in another casing reaches the backend unrenamed, and a client `X-Forwarded-Host` can get through beside or instead of Tent's value. The issue has the table of observed cases.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Add the middleware](proxy/01-add-middleware.md)
- [02 — Wire it into both backend rules](proxy/02-wire-rules.md)
- [03 — Update the docs](proxy/03-update-docs.md)

## CI Checks
- `proxy/`: `docker-compose run --rm proxy_tests` (CI job: `proxy_extension_tests`)
- `proxy/`: `docker-compose run --rm proxy_lint` (CI job: `proxy_lint`)

## Notes
- The spec asks for a security review of pull requests that touch proxy rules.
- Production behaviour is unchanged with `VEGA_COOKIE_SECURE` unset. A client sending `host` in another casing is now renamed like a canonical one.
- Apache already merges same-name headers and rejects a second `Host`, so the several-casings cases are only reachable in unit specs.
