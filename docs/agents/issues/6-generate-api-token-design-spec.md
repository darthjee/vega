# Issue: Generate API token design spec

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description

#5 (this issue's parent) introduces a general, resource-scoped API token mechanism for Vega. Vega has no token concept today: auth is cookie/JWT-based (see `backend/src/auth/`, which already has a reusable `hashed-token.base.ts` pattern this spec can build on). The token's exact format, storage and transport are explicitly undecided — that design work is this issue.

This issue generates the spec for #5. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub does not exist yet — that is expected: generating it is this issue's own work, not a prerequisite for it.

## Solution

### What to do

- Create the hub and its parts at the path in this issue's pointer. Split the spec into parts covering at least: the token entity and its scoping model (tied to a specific resource, not the whole account), storage (hashing, rotation), the non-cookie (Bearer-style) authentication path/guard, the create/list/revoke API, and security notes — informed by, but not copying, Kerghan's precedent (all-or-nothing per-user tokens, cookie-only auth, no Bearer support, itself flagged there as needing its own security review).
- The scoping model part must also say how a resource-scoped token interacts with Vega's existing user-or-organization ownership model (`docs/agents/architecture/owner-context.md`) — e.g. whether a token's access is additionally bounded by the owning user/organization's own role, or is independent of it.
- Start the hub's `## Fold map`: map every part or section to a destination under `docs/agents`, or to `drop`. Later issues refine it.
- Set the hub `Status` to `Drafting`, then straight to `Ready` once drafting is complete — no enhancement issue follows in this split to do it.
- Set the hub's `**Folded by:**` to `#8` (the fold sub-issue of #5, already created by the same split as this issue).
- Add the row for the hub to `docs/agents/specs.md`.

### Scope

This issue produces design documents only — no code, no migration, no endpoint. Implementation is the later implementation-split issue (#7) and its own sub-issues, once this hub's `Status` is `Ready`.

The exact token format, the specific storage/hashing scheme, and the exact transport mechanism (header name, scheme) are deliberately **not** pre-decided by this issue body — that is this issue's own work to settle, and the decision belongs in the spec, not here. Resolve each by evaluating alternatives inside the spec itself (e.g. a short "Alternatives considered" note per part), not by picking the first option that comes to mind.

A frontend/UI for creating, viewing or revoking tokens is explicitly **out of scope** for this spec: the API is consumed directly for now (e.g. by the chat epic), and a token-management UI, if ever needed, is a separate later issue.

The spec must explicitly cover, in whichever part fits best:

- **Edge cases**: token expiry (if any — or an explicit decision that tokens don't expire and only revoke), revocation while a request is in flight, more than one token per resource, and — important for the list endpoint — that listing tokens never returns the raw secret, only metadata (id, label, scope, created/last-used timestamps).
- **Security**: timing-safe comparison of the presented token against its stored hash, whether/how token usage should be rate-limited, and whether a global admin can view/revoke another user's tokens (e.g. for incident response) — each of these can be an explicit open question carried into the spec rather than solved here, but it must be named. Each part ends with the spec convention's `## Required tests` section (see `docs/agents/specs.md#conventions`), which doubles as this issue's testing strategy — no separate test plan is needed here since this issue writes no code.
- **Performance**: token verification must stay an indexed exact-match lookup, mirroring `HashedTokenBase.tokenHash`'s existing unique index already used by refresh tokens — authentication should not add unbounded lookup cost.
- **Backward compatibility**: not applicable — Vega has no existing API token system to preserve compatibility with.

### Acceptance criteria

- The hub exists at the pointer path and every part it lists exists.
- The hub has `Status: Drafting`, moved to `Ready` once drafting is complete (no enhancement issue follows this split to set it), a `## Fold map` and a `**Folded by:**` line reading `#8`.
- `docs/agents/specs.md` has the row for the hub.
- Every part ends with a `## Reference` and a `## Required tests` section, per `docs/agents/specs.md`'s conventions.
- The edge cases, security and performance points listed under Scope are each addressed by name in some part (resolved, or explicitly carried forward as an open question for the implementation issues).
- The hub's scoping-model part names how a token interacts with the existing owner-context (user/organization) model, and no part introduces a UI/frontend concern.

### Dependencies

None — this is the first issue in the split of #5.
