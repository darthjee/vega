# Write the storage part

Write `docs/agents/specs/api-tokens/storage.md`: the token's storage, hashing and rotation design.

Decide, with a short "Alternatives considered" note (this is the issue's own work to settle, not
pre-decided): the exact token format (e.g. a random opaque secret vs. a structured/signed format),
the hashing scheme to store it with, and whether tokens rotate (a refresh-token-style rotation like
`TokenService#rotateTokens`) or stay static until revoked — long-lived Bearer credentials handed to
an unattended agent (#5's use case) favor static tokens over the login-session rotation pattern,
but the spec must say so explicitly rather than assume it.

Reuse, or explicitly diverge from and say why, the existing hashing helper
(`backend/src/core/token-hash.ts`, wrapped by `TokenService#hashToken`) so the new storage doesn't
silently drift from the refresh-token pattern it's modeled on.

Must name this performance point: token verification must stay an indexed exact-match lookup,
mirroring `HashedTokenBase.tokenHash`'s existing unique index already used by refresh tokens, so
authentication does not add unbounded lookup cost.

End with `## Reference` and `## Required tests`.

## Files to Change

- `docs/agents/specs/api-tokens/storage.md` — new spec part: token format, hashing and rotation.
