# Write the auth-guard part

Write `docs/agents/specs/api-tokens/auth-guard.md`: the non-cookie (Bearer-style) authentication
path, as an alternative to Vega's existing cookie/JWT auth (see `backend/src/auth/` — there is no
existing Bearer guard to extend).

Decide, with a short "Alternatives considered" note: the exact transport (header name and scheme —
e.g. `Authorization: Bearer <token>` vs. a custom header) and how the guard resolves the presented
token to its owning user/organization and scoped resource for downstream authorization checks
(cross-reference `model.md`'s scoping model once it exists).

Must name this security point, resolved here (not an open question, since it's a correctness
requirement, not a product trade-off): the presented token must be compared against its stored
hash with a timing-safe comparison. Vega's existing `dummy-digest.ts` defends a related timing
side-channel (username enumeration via bcrypt lookups) with a constant-time fallback compare when
no row is found — the spec should say explicitly whether an equivalent dummy-hash-fallback is
needed here too, or whether an exact-match hash lookup is sufficient on its own.

End with `## Reference` and `## Required tests`.

## Files to Change

- `docs/agents/specs/api-tokens/auth-guard.md` — new spec part: Bearer-style auth guard.
