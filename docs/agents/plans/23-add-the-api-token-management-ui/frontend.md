# Frontend Plan: Add the API token management UI

Main plan: [plan.md](plan.md)

## Shared contracts

Use the route, action and registry names in [plan.md](plan.md#shared-contracts).

API (already implemented by #19, cookie session only):

- `GET /api-tokens.json` → `[{ id, label, resourceType, resourceId, createdAt, lastUsedAt }]`.
- `POST /api-tokens.json` with `{ label, resourceType, resourceId }` (`resourceId` a JSON number,
  no other field) → `201 { id, token, label, resourceType, resourceId, createdAt }`.
- `DELETE /api-tokens/:id.json` → `204`.
- Organization paths are prefixed with `/orgs/<id>` (`contextPath`).

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:4665ec46a40591a4defc20d398d4ea53fc0b42464d3b85021875d5e4a3f61bb2`
The spec wins on technical detail; the issue on scope.

## Steps

- [01 — Client, permission, registry and validation](frontend/01-foundations.md)
- [02 — Token page](frontend/02-page.md)
- [03 — Route, section and menu item](frontend/03-navigation.md)

## CI Checks
- `frontend`: `docker-compose run --rm vega_fe yarn test` (CI job: `jasmine`)
- `frontend`: `docker-compose run --rm vega_fe yarn lint` (CI job: `frontend-checks`)

## Notes
- The issue's `## Decisions` section is part of the requirements, along with `ui.md`'s `Required tests`.
- Don't import the todo module's `TodoGate`, `useTodoStatus` or `todoErrors`: it is the example
  module. Follow the same pattern, using `NotFound`, `PermissionDenied` and `isSessionExpired`.
