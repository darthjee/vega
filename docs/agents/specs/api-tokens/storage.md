# Storage: format, hashing and rotation

## Token format

The presented token is a random opaque secret, prefixed for recognizability: `vga_<96 hex chars>`
— the prefix is a static literal, the hex part `randomBytes(48).toString('hex')`, the same
generation call `TokenService#issueTokens` already uses for refresh tokens.

**Alternatives considered:**

- A structured/signed token (JWT-like, carrying the owner and resource claims in a signed payload)
  was considered, to let the guard verify a presented token without a database round trip. Rejected:
  revocation must take effect immediately (a user who revokes a leaked token needs it dead *now*),
  and a signed token can only be revoked early via a blocklist — which still needs a database
  lookup per request, so the supposed round-trip savings disappear while a second verification
  mechanism (signature checking) is added for no benefit. An opaque, hash-looked-up secret, exactly
  like the existing refresh token, avoids this entirely.
- No prefix (a bare hex string, like the refresh token) was considered. Rejected in favor of a
  short static prefix: a prefixed token is recognizable at a glance in logs, error reports or a
  committed secret-scanning rule, which a bare hex string is not — see
  [security.md](security.md) for the logging implication this creates.

## Hashing

Reuses the existing `hashToken()` helper (`backend/src/core/token-hash.ts`, SHA-256 hex digest) —
the same function `TokenService#hashToken` wraps for refresh tokens and `PasswordResetService` uses
for reset tokens. This is an explicit decision **not** to diverge: one hashing implementation for
every opaque, database-looked-up secret in the backend, so a future change to it (e.g. a stronger
digest) only has one place to update.

The presented token is hashed and looked up by exact equality against `token_hash`; the plaintext
secret is never stored, exactly as for refresh and password-reset tokens.

## Rotation

API tokens are **static**: unlike refresh tokens, they are never rotated. A refresh token's
rotation exists to limit a stolen session's lifetime automatically; an API token handed to an
unattended agent is the opposite case — the agent stores the secret once and keeps using it, with
no login flow to receive a replacement. Rotating it out from under the agent on some schedule would
silently break it. The only way a token stops being valid is explicit revocation
(`revoked_at` set) by its owner, per [api.md](api.md)'s revoke endpoint — there is no
`rotateTokens`-style replacement path for this entity.

## Performance

Verification is a single indexed exact-match lookup on `token_hash`'s unique index — the same
pattern `HashedTokenBase.tokenHash`'s unique index already gives refresh tokens, so an unbounded
table of issued API tokens does not add unbounded lookup cost to every Bearer-authenticated
request: the cost is the same `O(log n)` index lookup regardless of how many tokens exist.

## Reference

- [`token-hash.ts`](https://github.com/darthjee/vega/blob/main/backend/src/core/token-hash.ts)
- [`TokenService`](https://github.com/darthjee/vega/blob/main/backend/src/auth/token.service.ts)
- [`HashedTokenBase`](https://github.com/darthjee/vega/blob/main/backend/src/auth/entities/hashed-token.base.ts)

## Required tests

- Creating a token returns the raw `vga_`-prefixed secret exactly once (the create response); the
  persisted row never contains it, only its SHA-256 hash.
- A presented token is found by its hash under an exact-match lookup; a token differing by even one
  character finds no row.
- No code path rotates or replaces an existing `ApiToken` row's `token_hash`; the only state
  transition on a row is setting `revoked_at`.
