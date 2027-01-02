# Backend plan: Chat channels: backend model and owner management

## Overview
A new always-on `ChannelModule` (`backend/src/channel/`), modeled on the Todo module: two
entities, one migration, shared field rules, a thin controller with four personal-path routes, and
their tests. One documentation step, performed by the architect.

## Context
Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

- Issue: [78-chat-channels-backend-model-and-owner-management.md](../../issues/78-chat-channels-backend-model-and-owner-management.md)
- No change to `core/` guards, the API token contract, `auth/`, the proxy, Navi or infra. No new
  env var. Message routes and sequence allocation belong to #79, the UI to #80, the spec fold to #66.

## Steps
1. [Model and migration](backend/01-model-and-migration.md)
2. [Field rules](backend/02-field-rules.md)
3. [Service, controller and module](backend/03-routes.md)
4. [Route, authorization and security tests](backend/04-route-tests.md)
5. [Rate limit record (architect)](backend/05-rate-limit-record.md)

## CI Checks
From `.circleci/config.yml`, all for `backend/`, run only through docker-compose:

- `backend_tests`: `docker-compose run --rm vega_tests yarn coverage`
- `backend_checks`: `docker-compose run --rm vega_tests yarn lint`
- `backend_integration`: `docker-compose run --rm vega_tests yarn test:integration` (throwaway MySQL)

Also verify `yarn build`, and `migration:run` then `migration:revert` against the dev database
(`vega_app`, with `-f docker-compose.yml -f docker-compose.ports.yml`).

## Notes
- The module is imported directly into `AppModule`, like `TodoModule`. The "lazy" classification is
  not used: a lazily loaded module's controller routes would not be registered.
- `@OwnerScopedController`/`@OwnerScopedCollection` must not be used: both mount `orgs/:orgId`.
- A security review is required (new endpoints, token authorization, user input).
- Channel names, author labels, contents and `Authorization` headers are never logged.
