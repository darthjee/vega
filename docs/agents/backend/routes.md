# Routes

Per-endpoint reference for backend routes, one file per domain, complementing the
entity/event-focused `docs/agents/modules/` pages.

- [Auth](routes/auth.md) — `/auth/*.json`: login, register, refresh, logoff, status, recovery,
  device authorization
- [Admin](routes/admin.md) — `/admin/users/*.json`: user search, edit, approve, deny, recovery
  tools
- [Organizations](routes/orgs.md) — `/orgs.json`, `/orgs/:orgId.json`: list, create, show and
  rename the caller's organizations
- [Todo](routes/todo.md) — `/todo/*.json` and `/orgs/:orgId/todo/*.json`: the owner-scoped example
  module's lists and items
- [Channels](routes/channels.md) — `/channels.json`, `/channels/:id.json` and
  `/channels/:id/messages.json`: user-owned chat channels and their messages
- [API tokens](routes/api-tokens.md) — `/api-tokens*.json` and `/orgs/:orgId/api-tokens*.json`:
  create, list and revoke API tokens
- [Health](routes/health.md) — `/health.json` (liveness, with the application version) and
  `/ready.json` (readiness)

Future backend modules add their own entry here as they land.
