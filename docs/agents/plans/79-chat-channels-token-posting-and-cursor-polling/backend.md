# Backend Plan: Chat channels: token posting and cursor polling

Main plan: [plan.md](plan.md)

## Overview
Add `POST` and `GET /channels/:id/messages.json` to `backend/src/channel/`.

## Context
Channels, both entities, the migration, the message field rules and `@AllowApiToken('channel')` on
the show route already exist (#78).

Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Message routes
- Post: `@AllowApiToken('channel')`, `@StrictBody()`, minimum role `user`, `@NoCacheInvalidation()`,
  `never` cache class, uniform `404` without `@CurrentApiToken()`, `201` with
  `{ sequence, author, content, createdAt }`.
- Read: token or session, own parameter decorator over the raw query with the strict pipe
  (`after` 0..2147483647 default 0, `limit` 1..100 default 50), `never` cache class, message page
  `{ messages, nextCursor, hasMore }`.
- Allocate the sequence (increment `channel.last_sequence`, then insert) in one transaction, under a
  channel resolved with `ownerWhere()` after the token `resourceId` check. Logic lives in services.

Relies on: [api.md](../../specs/epic-agent-to-agent-chat-via-channels/api.md),
[authorization.md](../../specs/epic-agent-to-agent-chat-via-channels/authorization.md),
[polling.md](../../specs/epic-agent-to-agent-chat-via-channels/polling.md),
[model.md](../../specs/epic-agent-to-agent-chat-via-channels/model.md#sequence-allocation)

### Step 2 — Tests
- e2e specs: access table, uniform answers, revocation, validation, paging and replay, cache
  headers, log redaction, and the end-to-end flow.
- MySQL integration spec: concurrent posts get distinct consecutive sequences; a failed insert
  leaves no gap.

Relies on: [testing.md](../../specs/epic-agent-to-agent-chat-via-channels/testing.md#end-to-end),
[security.md](../../specs/epic-agent-to-agent-chat-via-channels/security.md)

## Files to Change
- `backend/src/channel/` — controller, service(s), DTOs, query decorator, serializers, module
- `backend/tests/channel/` — e2e, unit and integration specs

## CI Checks
- `backend`: `docker-compose run --rm vega_tests yarn lint`, `yarn test`, and the integration suite
  (service names and scripts as in `.circleci/config.yml`)

## Notes
- The architect updates the wording of the rate limit entry in
  `docs/agents/architecture/security/api-tokens.md` (no new decision, no rate limit).
- Warm-up: no channel route is `public`.
