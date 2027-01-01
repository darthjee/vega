**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Context

Issue #11 is an Epic for user-owned, token-gated agent-to-agent chat. This issue creates the design hub before implementation work is split. Consume the established API-token contract from #5 and the Vega-client contract from #9; do not redesign either prerequisite.

This issue generates the spec for #11. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## What to do

- Create the hub and its parts at the path in this issue's pointer. Organize the design around the channel/message model and ownership; channel-token authorization; message posting and bounded cursor-based polling; owner UI; Vega-client operations; security; and required tests.
- Record the issue's decisions: personal ownership, token-only channel access, free-form unverified author labels, polling for the first delivery model, and deferred membership/moderation, retention, rate limiting, abuse handling, and channel deletion. Document the precise contracts, validation, pagination/cursor, revocation, and uniform-access behavior the implementation needs.
- Start the hub's `## Fold map`: map every part or section to a destination under `docs/agents`, or to `drop`. Later issues refine it.
- Set the hub `Status` to `Drafting`.
- Set the hub's `**Folded by:**` to the bare `#N` of the fold issue, with no other words. The fold issue is <!-- fold-issue -->#66<!-- /fold-issue -->.
- Add the row for the hub to `docs/agents/specs.md`.

## Acceptance criteria

- The hub exists at the pointer path and every part it lists exists.
- The hub has `Status: Drafting`, a `## Fold map` and a `**Folded by:**` line that names the fold issue as a bare `#N`.
- `docs/agents/specs.md` has the row for the hub.
- The hub consumes the #5 API-token and #9 Vega-client contracts without duplicating or changing them.

## Dependencies

- Issue #5 and issue #9 must provide usable authentication/token and client-call contracts before this epic's work begins, as required by #11.

## Enhancement decisions

### Scope

The generation issue is complete only when it creates the pipeline hub and separates the design into reviewable parts. It must define the channel and message model, personal-owner channel management, channel-token consumption, bounded cursor-based polling, owner UI behavior, Vega-client operations, security invariants, required tests, and a complete fold map. It must not implement backend/frontend/client code or change the existing API-token and Vega-client contracts.

The proposed spec parts are:

- `model.md`: Channel and Message entities, personal owner scope, author-label and field validation, timestamps, indexes, and channel lifecycle assumptions.
- `authorization.md`: consumption of #5's resource-scoped token contract, channel binding, revocation, uniform inaccessible-channel responses, and denied cross-channel access.
- `api.md`: owner channel and token-management routes plus token-authenticated message post/list operations and cursor semantics.
- `polling.md`: bounded polling, deterministic ordering, cursor replay/ordering/duplication rules, payload limits, and cache behavior.
- `ui.md`: channel management, token management, message history, and live-feed behavior for the logged-in owner.
- `client.md`: Vega-client operations consuming #9 to connect with a channel token, post, and cursor-read/poll messages.
- `security.md`: capability isolation, secret handling, uniform failures, bounded inputs, logging, CSRF boundaries, and abuse limitations.
- `testing.md`: Docker-backed unit/integration/e2e coverage and acceptance criteria across backend, frontend, client, and owner-to-agent flow.
- `fold-map.md` may remain embedded in the hub instead of a separate part, but every hub section must have an explicit destination or `drop` row.

Channel deletion, membership/moderation, verified agent identity, public access, normal-account access to channel messages, rate limiting, retention, abuse handling, and automatic login remain out of scope.

### Alternative solutions

Use bounded cursor-based polling as the initial transport because it minimizes infrastructure and is reversible behind stable channel/cursor semantics. WebSockets and server-sent events are rejected for this generation issue until the spec is ready and a later product decision demonstrates required latency. Account-login access and verified author identities are also rejected: channel possession and a valid token are the access boundary, while the author label is self-asserted metadata.

Represent channel ownership as personal-user ownership, matching the issue's owner model. Organization ownership is deferred unless a later spec explicitly decides otherwise. Do not copy or reinvent #5's token entity; the spec must consume its public contract. Do not copy or redesign #9's Vega client; the spec must consume its public API and add channel operations only through that contract.

### Edge cases

The spec must define or require implementation to define:

- a token can read/post only to its bound channel, with uniform denial for unknown or inaccessible channels;
- revoked tokens stop new reads/posts without deleting message history or preventing owner management;
- channel names, author labels, and message content have explicit normalization and size/validation rules;
- author labels are required or normalized consistently but never used for authentication;
- cursor order is deterministic, and replay, missing, reordered, or duplicate cursor values do not expose data or duplicate history;
- pagination limits and response bounds are fixed and reject oversized or malformed requests consistently;
- channel and message records remain owner-scoped and are isolated by channel even when a token is presented;
- channel deletion is not assumed and requires a later separate decision.

### Backward compatibility

This is additive. Existing account-login behavior, organizations, API tokens, and Vega-client calls must remain valid and unchanged. The spec must preserve existing auth guard and cookie behavior, route conventions, owner-scoped data patterns, migrations, and Docker-backed test commands. Channel features may not create public routes, cross-origin exceptions, account-login fallbacks, or secret-bearing responses. If a future streaming transport is introduced, it must preserve the channel and cursor semantics established here.

### Testing strategy

The spec must include required tests for model constraints and owner isolation; #5 token acceptance, revocation, channel binding, and cross-channel denial; message validation and cursor behavior; UI owner management and polling/live-feed behavior; Vega-client token, post, and read operations; and an end-to-end owner-issues-token-to-agent-post-to-owner-feed flow. Tests must remain Docker Compose-backed and use the project's existing lint/unit/e2e suites; no host tooling may replace them.

Required-test sections must sit beside the rules they verify. The spec must not make a test claim that implementation issues cannot independently satisfy.

### Performance and security

The design must use indexed channel/cursor ordering and bounded payload and result limits. Polling must be bounded and cache-safe. Token values must be secret, hashed or otherwise stored according to #5, never returned after creation, never logged, and revocable. Message reads and writes must not reveal channel existence across an inaccessible/unknown-channel boundary. Add no broad account fallback or public access. Free-form author names must remain metadata, not identity verification.

### Spec structure and lifecycle

The hub must carry the exact pipeline fields immediately below its title: `Status: Drafting`, bare `Origin: #11`, and bare `Folded by: #66`. It must include `Goal`, `Scope`, `Parts`, `Fold map`, `Required tests`, and `Reference` sections as required by the project spec conventions. It must add the active-spec row to `docs/agents/specs.md` and initialize every part and Fold-map destination. Each spec file must end with a `Reference` section and a `Required tests` section next to the rules it verifies.

Generation should be realistic enough that #64 can refine it, but it is not required to over-specify implementation details merely invented for this issue. Open decisions must be resolved or explicitly marked with one of the spec's allowed follow-up mechanisms rather than left ambiguous in implementation.

### Acceptance target

The issue is ready when a reviewer can trace every #11 requirement to a spec part, every spec part has a test contract and fold destination, #5 and #9 dependencies are identified without redesign, and #64 has a clear independent review/revision scope. The spec remains `Drafting` until enhancement is complete.

## Autonomous decisions

- **Missing spec:** the absent hub does not block this issue, because creating it is the deliverable (owner answer below; `spec-pipeline.md` also exempts a `Spec Generation` issue whose hub never existed).
- **Fold map location:** `## Fold map` lives in the hub and no `fold-map.md` part is created (`docs/agents/specs.md` requires the map in the hub).
- **Hub field syntax:** the hub writes the fields as `- **Status:** Drafting`, `- **Origin:** #11` and `- **Folded by:** #66` directly under its title (the line syntax in `docs/agents/specs.md`).
- **#5 contract:** the spec consumes the shipped API-token contract in `docs/agents/modules/auth/api-tokens.md` and `docs/agents/backend/routes/api-tokens.md`, including its `401` for unknown or revoked tokens, uniform `404` for wrong owner or resource, and the `never` cache class for token requests (existing convention).
- **Token management:** channels reuse the existing API-token routes and page with resource type `channel`, registered in the frontend resource-type registry; no new token routes or token UI are specified, and `api.md` and `ui.md` cover only that integration (existing convention).
- **Resource ownership:** token creation checks only the shape of the scope, so the spec requires each channel route to verify that the addressed channel matches the token's resource and owner (existing convention). An organization token never reaches a personally owned channel.
- **#9 dependency:** the client is not built or specified yet, so `client.md` defines the required operations (connect with a token, post with an author label, cursor read and poll) and their HTTP contract, and leaves command names, output, packaging and configuration to the Vega client spec (#67 to #69) (assumption: smallest scope that does not redesign #9).
- **Rate limiting:** no rate limit in the first version, as this issue states; `security.md` records it as an explicit decision, because `docs/agents/architecture/security/api-tokens.md` requires the first route using `@AllowApiToken()` to decide a limit before shipping.

### Answered: discuss

> Spec not ready (missing): the issue declares docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md, which does not exist yet. #63 is the Spec Generation issue meant to create it, but auto-discuss-issue (and apparently auto-plan-issue) has no generation exemption. Should #63 be resolved another way (for example interactively with /discuss-issue 63, choosing to proceed without the spec), or should the arcanum skills be fixed to exempt Spec Generation issues first?

> Create the hub as part of this issue

## Follow-ups

- Chat will be the first feature to accept API tokens. Shipping it without a rate limit leaves token writes unthrottled; the owner may want to revisit the deferral during #64, starting from the defaults in `docs/agents/architecture/security/api-tokens.md`.
- `auto-plan-issue` does not apply the `Spec Generation` exemption described in the arcanum spec pipeline, so planning this issue may still report the spec as not ready.
