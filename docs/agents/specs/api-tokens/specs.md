# API tokens

- **Status:** Ready
- **Origin:** #6
- **Folded by:** #8

## Goal

A general, resource-scoped API token mechanism for Vega, so an unattended agent can call Vega's
API as itself, without the user's own login, scoped to a single resource rather than the whole
account. Introduced as a prerequisite for the agent-to-agent chat epic (#5's linked epic), but
deliberately generic — the chat epic is one consumer, not the only one.

## Scope

In scope: the token entity and its scoping model, storage (format, hashing, rotation), a
non-cookie (Bearer-style) authentication guard, the create/list/revoke API, the security
properties that follow from them, and the design of the token management UI.

Out of scope: implementing any of this — the implementation-split issue (#7) and its own
sub-issues do that once this hub's `Status` is `Ready`.

## Parts

- [model.md](model.md) — the token entity and its scoping model.
- [storage.md](storage.md) — token format, hashing and rotation.
- [auth-guard.md](auth-guard.md) — the Bearer-style authentication guard.
- [api.md](api.md) — the create/list/revoke API.
- [security.md](security.md) — security notes and open questions.
- [ui.md](ui.md) — the token management UI.

## Fold map

| Part / section | Destination |
| --- | --- |
| hub: Goal, Scope | `drop` |
| `model.md` | `docs/agents/modules/auth/api-tokens.md` |
| `storage.md` | `docs/agents/modules/auth/api-tokens.md` |
| `auth-guard.md` | `docs/agents/modules/auth/api-tokens.md` |
| `api.md` | `docs/agents/backend/routes/api-tokens.md` |
| `security.md` | `docs/agents/architecture/security/api-tokens.md` |
| `ui.md` | `docs/agents/modules/auth/api-tokens/frontend.md` |
