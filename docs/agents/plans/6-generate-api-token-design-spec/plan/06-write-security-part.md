# Write the security notes part

Write `docs/agents/specs/api-tokens/security.md`: a dedicated security-notes part, cross-
referencing `auth-guard.md`'s timing-safe comparison and `model.md`'s scoping model rather than
repeating them.

Must explicitly name, each resolved or carried forward as an explicit open question (acceptable
per the issue's Scope section — naming it is enough):

- Whether/how token usage should be rate-limited.
- Whether a global admin can view/revoke another user's tokens (e.g. for incident response).

Must also record, as context (not a decision this part makes): Kerghan — a comparable system
checked for precedent — uses all-or-nothing per-user tokens with no scoping and cookie-only auth
with no Bearer support, and is itself flagged there as needing a dedicated security review before
adding one; this spec is designed fresh, informed by but not copying that pattern.

End with `## Reference` and `## Required tests`.

## Files to Change

- `docs/agents/specs/api-tokens/security.md` — new spec part: security notes and open questions.
