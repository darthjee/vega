**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Context

Issue #11 is an Epic for user-owned, token-gated agent-to-agent chat. This issue independently reviews and refines the generated design before implementation work is split. The spec hub is the path in this issue's `**Spec hub:**` pointer. Read the hub first; it is the source of truth.

## What to do

- Refine the part or parts named below, in place, in the hub's directory:
  - Review all hub parts for a complete, internally consistent channel/message model, owner and channel-token authorization boundaries, API contracts, bounded cursor-based polling, human UI, Vega-client operations, security, required tests, and fold destinations.
  - Resolve ambiguities needed for independent implementation issues, including validation and size limits, token revocation behavior, deterministic ordering and cursor semantics, and uniform inaccessible/unknown-channel behavior.
  - Confirm the spec consumes the contracts from #5 and #9 and does not redesign or duplicate either prerequisite.
- Keep the hub's `## Fold map` in step with the changes: every part or section keeps a destination, or `drop`.
- If this is the enhancement that closes last, set the hub's `Status` to `Ready`. Leave it `Drafting` otherwise.

## Acceptance criteria

- The named parts are refined and consistent with the rest of the hub.
- The `## Fold map` still covers every part and section.
- The hub's `Status` is `Ready` only once the last enhancement has closed.
- A reviewer can derive implementation issues from the spec without inventing or revisiting core product decisions.

## Dependencies

- Depends on the generation issue that creates the chat spec hub.
- Issue #5 and issue #9 must provide usable prerequisite contracts before this epic's work begins, as required by #11.

## Review criteria and preferred defaults

Use these as the review baseline, not as permission to redesign #5 or #9. Confirm each choice against the generated hub and settled prerequisite contracts; record any justified departure in the hub.

- **Scope:** Keep the review focused on the user-owned, token-gated channel/message feature and its API, owner UI, client operations, security, tests, and fold map. Do not add membership, moderation, public access, verified agent identity, channel deletion, retention, rate limiting, or abuse policy without an explicit product decision.
- **Alternatives:** Prefer bounded cursor-based polling for the initial delivery over WebSockets/SSE; it is simpler and reversible if channel and cursor semantics remain transport-independent. Prefer personal user ownership and free-form, unverified author labels because those follow #11. Consume #5's token contract and #9's client contract rather than defining substitutes.
- **Edge cases:** Ensure token revocation denies subsequent reads and writes while preserving history; isolate tokens to their bound channel; use deterministic ordering and stable bounded cursors; define limits and validation for channel names, author labels, and message payloads; return uniform inaccessible/unknown-channel behavior; and do not imply channel deletion until it is decided.
- **Compatibility:** Treat chat as additive. Do not change existing login/cookie behavior, token/client contracts, or introduce public routes or broad account access as a fallback. Preserve cursor and channel semantics if a later transport changes.
- **Testing:** Require tests beside the relevant contracts for ownership/isolation, token binding and revocation, validation and cursor behavior, UI management/feed behavior, client post/read operations, and the owner-to-agent-to-owner flow. Use the project's Docker Compose-backed test workflow.
- **Performance and security:** Bound polling, payloads, and page sizes; use indexed deterministic channel/cursor ordering; keep token secrets out of responses and logs as required by #5; and do not leak channel existence across authorization failures.
- **Completion:** Set `Ready` only after the actual hub and every part have been reviewed, the fold map covers all content, and the contracts above are coherent with usable #5/#9 dependencies. If this is not the last enhancement, leave the hub `Drafting`.

## Execution gate and open question

**Update:** the gate is cleared for this review, and the paragraph and question below are kept as history. #63 is closed and the hub and its eight parts exist. The API token contract of #5 is implemented and documented in `docs/agents/modules/auth/api-tokens.md`. The client foundation of #9 (authentication, configuration, output, exit codes and retries) is specified in `docs/agents/specs/vega-client/`, still `Drafting`; its channel operations (#69) consume the chat API from this spec, so this review does not wait for them.

The hub named at the top of this issue does not currently exist, generation issue #63 is still open, and #5/#9 do not yet provide settled contracts. Therefore this issue cannot perform its stated review or responsibly mark the hub `Ready` yet. Do not invent the missing hub or prerequisite contracts. Once they are available, apply the review criteria above to the actual hub and record any decisions or justified departures there.

**Question for the issue owner:** Should #64 remain blocked until #63 creates the hub and #5/#9 provide usable contracts, or should enhancement begin against a generated draft while those prerequisite contracts are still provisional? The conservative default is to wait, because this issue explicitly requires reviewing the actual hub and consuming the prerequisite contracts.

Answer:

> Create the hub as part of this issue

## Solution

Review the hub and all eight parts against the criteria above and the code they rely on, then:

- Turn the three defaults the hub lists as "To be confirmed by the review of this spec (#64)" into decisions, as recorded under Autonomous decisions, and remove that list from the hub.
- State in `api.md` that the channel controller is mounted on the personal path only, so it cannot use `@OwnerScopedController`, which also mounts `orgs/:orgId`; it must still declare the owner scope, the `user-scoped` cache class and the owner invalidation.
- Fix any other inconsistency the review finds, keeping the fold map in step.
- Set the hub's `Status` to `Ready`, and update the Status column of its row in `docs/agents/specs.md` in the same PR, as the pipeline spec lifecycle requires.

The change is documentation only: no backend, frontend or client code.

## Autonomous decisions

- **Execution gate:** Proceed with the review. The owner's condition for unblocking (#63 creates the hub, #5 and #9 provide usable contracts) is taken as met, and this supersedes the statement above that the hub is missing (assumption: for #9, the client spec's foundation counts as usable, since waiting for its channel operations in #69 would be circular).
- **Hub creation:** Nothing to create here; the hub was delivered by #63, which covers the answer "Create the hub as part of this issue" (existing repository state).
- **Owner's session access:** The owner's session reads messages and cannot post (the history and live feed UI need reads; agents post with tokens only, as the epic states).
- **Channel rename:** Keep rename, with no deletion (assumption: smallest channel management beyond create and list, additive and easy to drop before implementation).
- **Rate limiting:** Ship token reads and writes without a limit, keeping the accepted risk documented in `security.md`, which is the decision the API token security page requires (assumption: this issue forbids adding rate limiting without a product decision, and a `429` can be added later without changing the contract).
- **Hub status:** Set `Ready` when this issue closes (it is the only enhancement of the chat spec).
- **New top-level folder:** not applicable (the change stays inside `docs/agents/`).

## Follow-ups

- #69 has an open blocking question about waiting for the chat contract; it can be answered once this issue is merged.
- #65's readiness gate requires a settled Vega-client contract, so it depends on #69 as well as on this issue.
- A rate limit for channel routes remains a product decision for the owner.
