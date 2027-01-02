# Frontend plan: Chat channels: web UI

## Overview
The owner lists, creates and renames channels, reads a channel's history and follows new messages through bounded polling. Channel tokens are managed on the existing API tokens page.

## Context
Spec: [Agent-to-agent chat via channels](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)
Spec revision: `sha256:785c5cc964def4b0b290154816148d18157fab8570b767ae123963d29f0ea976`
The spec wins on technical detail; the issue on scope.

The backend routes exist (`backend/src/channel/channel.controller.ts`), personal only:

| Route | Response |
| --- | --- |
| `GET /channels.json` | `[{ id, name, createdAt }]`, ordered by id |
| `POST /channels.json` `{ name }` | `{ id, name, createdAt }` |
| `GET /channels/:id.json` | `{ id, name, createdAt, lastSequence }` |
| `PATCH /channels/:id.json` `{ name }` | `{ id, name, createdAt }` |
| `GET /channels/:id/messages.json?after&limit` | `{ messages: [{ sequence, author, content, createdAt }], nextCursor, hasMore }` |

Unknown query parameters answer `400`, so send only `after` and `limit`.

## Steps
1. [Channels client and resource type](frontend/01-client-and-resource-type.md)
2. [Channel list page, route and navigation](frontend/02-channel-list-page.md)
3. [Channel page and history](frontend/03-channel-page-and-history.md)
4. [Live feed](frontend/04-live-feed.md)

## CI Checks
From `.circleci/config.yml`, for `frontend/`, run from the repository root:

- `jasmine` job: `docker-compose run --rm vega_fe yarn coverage` (or `yarn test`)
- `frontend-checks` job: `docker-compose run --rm vega_fe yarn lint`

Also check that `docker-compose run --rm vega_fe yarn build` succeeds.

## Notes
- Out of scope: message input, deletion or editing, organization channels, a new token screen, preselecting the channel on the API tokens page, and backend, proxy or Navi changes.
- Permanent docs, handled by the architect:
  - `docs/agents/modules/auth/api-tokens/frontend.md`: says no resource type is registered.
  - `docs/agents/architecture/frontend.md`: says the registry starts empty and the page shows an explanation; its directory layout needs the channel files.
- Folding the spec into `docs/agents/modules/channels/` stays with #66.
- Hooks cannot be rendered in specs (`renderToStaticMarkup` only). Keep logic in controllers, helpers and plain classes with injected client, timers and document; keep hooks as thin wiring.
- A `404` from "load older" is shown as an ordinary load error (issue); the live feed's next read reports Not found.
- `ApiClient` rejects an expired session (`isSessionExpired`); the client comments also allow `undefined`. Handle both silently.
