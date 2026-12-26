# Documentation

Update the hub with the decisions it does not cover (guard placement in `core/`, the resource-type argument, the approval rule, the request-handling table and cache headers), and describe the guard in the architecture docs. Keep the hub's fold map unchanged.

Relies on: [specs.md](../../../specs/api-tokens/specs.md)

## Files to Change
- `docs/agents/specs/api-tokens/auth-guard.md` — new decisions
- `docs/agents/architecture/owner-context.md` — guard order
- `docs/agents/architecture/backend.md`, `docs/agents/architecture/backend/guards.md` — guard chain and opt-in
- `docs/agents/architecture/caching.md` — token requests use the `never` class
- `docs/agents/architecture/security/review-checklist.md` — handler checks `resourceId`
