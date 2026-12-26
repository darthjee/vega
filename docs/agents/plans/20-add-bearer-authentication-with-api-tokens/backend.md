# Backend Plan: Add Bearer authentication with API tokens

Issue: [20-add-bearer-authentication-with-api-tokens.md](../../issues/20-add-bearer-authentication-with-api-tokens.md)

Main plan: [plan.md](plan.md)

## Overview
Add `ApiTokenGuard` and the `@AllowApiToken(resourceType)` opt-in so a route can authenticate a Bearer API token. No production route opts in; behaviour is proven on test-only controllers.

## Context
API tokens can be created, listed and revoked (#19) and the proxy already bypasses the cache for `Authorization` requests (#18), but nothing accepts a token. The issue's "Design decisions" section holds the request-handling table this plan implements.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:b486b63188d701420b00fb566e137d23d1cbe8267a55b7c231920cea1d03b948`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Core contracts](backend/01-core-contracts.md)
- [02 — Token lookup in Auth](backend/02-token-lookup.md)
- [03 — Guard, wiring and cache headers](backend/03-guard-and-wiring.md)
- [04 — End-to-end and coverage specs](backend/04-specs.md)
- [05 — Documentation](backend/05-docs.md)

## CI Checks
Run through `docker-compose` (service `vega_tests`), never on the host.
- `backend`: `yarn coverage` (CI job: `backend_tests`)
- `backend`: `yarn lint` (CI job: `backend_checks`)
- `backend`: `yarn test:integration` (CI job: `backend_integration`)

## Notes
- Risk: an opted-in handler that forgets to compare `resourceId`. It cannot be enforced structurally, so it goes on the review checklist.
- `security` reviews the change read-only.
- Rate limiting and global admin visibility stay out of scope.
