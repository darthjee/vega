# Write the token entity & scoping-model part

Write `docs/agents/specs/api-tokens/model.md`: the token entity (decide its fields — at minimum an
id, the hashed secret, an owner reference, a human-readable label, the scoped resource reference,
and timestamps) and the scoping model that ties a token to **one specific resource**, never the
whole account (per #5's "not blanket account access").

Build on the existing reusable pattern, `backend/src/auth/entities/hashed-token.base.ts`
(subclassed today by `RefreshToken` and `PasswordResetToken`) — decide, and say explicitly, whether
the new entity extends it or is deliberately separate (e.g. because it needs a resource reference
`HashedTokenBase` has no field for).

Must explicitly say how a resource-scoped token's access relates to Vega's existing user-or-
organization ownership model (`docs/agents/architecture/owner-context.md`) — e.g. whether the
token's access is additionally bounded by the owning user/organization's current role, or
independent of it.

Must name these edge cases (resolved, or carried forward as an explicit open question):

- Token expiry — or an explicit decision that tokens don't expire and are only revoked.
- More than one token per resource.

End with `## Reference` (external links only, per `docs/agents/specs.md#conventions` — no local
file-system paths) and `## Required tests`.

## Files to Change

- `docs/agents/specs/api-tokens/model.md` — new spec part: token entity + scoping model.
