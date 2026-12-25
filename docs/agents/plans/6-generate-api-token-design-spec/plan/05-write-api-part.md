# Write the create/list/revoke API part

Write `docs/agents/specs/api-tokens/api.md`: the create, list and revoke endpoints' request/
response shapes, following the create/list/revoke requirement from #5 ("created, listed, and
revoked by the owning user").

Must name these edge cases (resolved, or carried forward as an explicit open question):

- Revocation while a request authenticated with that token is already in flight.
- The list endpoint never returns the raw secret — only metadata (id, label, scope,
  created/last-used timestamps), per the issue's explicit requirement. The raw secret is returned
  once, by the create endpoint's response, and never again.

This part depends on `model.md` (entity/scoping fields to expose) and `storage.md` (whether tokens
rotate, which affects whether "revoke" and "regenerate" are the same action or different ones) —
write it after those, or note any field it needs that isn't finalized yet.

End with `## Reference` and `## Required tests`.

## Files to Change

- `docs/agents/specs/api-tokens/api.md` — new spec part: create/list/revoke API shapes.
