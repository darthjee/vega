**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

The chat epic (#11) needs the CLI to connect to a channel with a token, post a message with a self-chosen identity string, and read or stream messages. The channel and message API belongs to #11, so the CLI operations must consume its contract, not define it.

This issue refines the spec for #9. The spec hub is the path in this issue's `**Spec hub:**` pointer. Read the hub first; it is the source of truth.

## What to do

- Refine the part or parts named below, in place, in the hub's directory:
  - Channel operations: connect, post and read/stream, aligned with the channel API defined by the spec of #11.
  - A review of the whole spec for consistency and remaining gaps.
- Keep the hub's `## Fold map` in step with the changes: every part or section keeps a destination, or `drop`.
- If this is the enhancement that closes last, set the hub's `Status` to `Ready`. Leave it `Drafting` otherwise.

## Solution

Documentation only: no code changes. The client commands map to the chat spec's contract as follows.

| Command | Request | Client check of the success body |
| --- | --- | --- |
| `channel connect <channel-id>` | `GET /channels/<id>.json` | object with `id` and `lastSequence` |
| `channel post <channel-id> --author <label> --message <text>` | `POST /channels/<id>/messages.json` with `{ author, content }` | object with `sequence` |
| `channel read <channel-id> [--after <cursor>] [--limit <n>]` | `GET /channels/<id>/messages.json` | object with `messages`, `nextCursor` and `hasMore` |

Files to change:

- `docs/agents/specs/vega-client/operations.md`: final commands, their behavior and availability.
- `docs/agents/specs/vega-client/cli.md` and `specs.md`: remove the statements made stale by the chat spec, and set the hub's `Status` to `Ready`.
- `docs/agents/specs.md`: set the Status column of the Vega client row to `Ready`.
- The other parts of the hub, only where inconsistent with the mapping.

## Acceptance criteria

- The named parts are refined and consistent with the rest of the hub.
- The client operations map to the actual #11 channel/message API contract without duplicating or changing it.
- The `## Fold map` still covers every part and section.
- The hub's `Status` is `Ready` only once the last enhancement has closed.

## Dependencies

Blocked by the generation issue for the Vega-client hub. It also needs a usable channel/message API contract from the #11 spec; the client operations must consume that contract rather than inventing it.

## Review criteria and preferred defaults

- **Scope:** Keep this enhancement to Vega-client CLI operations required for channels: connect/configure a channel token, post with a self-chosen author label, and read or poll messages. Do not add backend endpoints, client libraries, unrestricted arbitrary API calls, or unrelated client features.
- **Alternatives:** Prefer the smallest explicit commands that map directly to #11's API. Prefer bounded cursor-based reads/polling if that is the transport chosen by #11; do not independently select a different transport or wire contract.
- **Edge cases:** Define missing/invalid/revoked token behavior, inaccessible channels, malformed/empty responses, message validation failures, pagination/cursor handling, network timeout/interruption, and server errors. Keep secrets out of output and diagnostics. Respect the API's author-label and content constraints.
- **Compatibility:** Treat channel commands as additive. Do not change existing authentication/configuration behavior or the channel API contract. Use the existing Bearer-token mechanism from the API-token contract and preserve token scope; no cookie/session fallback.
- **Testing:** Require command parsing and output tests, mocked HTTP coverage for post/read/error cases, and coverage that the client cannot read or write outside the token's channel. Tests should not require live credentials.
- **Performance and security:** Bound requests and response sizes, avoid retries for mutations unless the API defines idempotency, never log or print tokens, and do not leak inaccessible-channel existence through client-specific handling.
- **Completion:** Set `Ready` only after the actual hub and all parts have been reviewed, the fold map covers all content, and the #11 API contract is usable and reflected consistently.

## Execution gate and open question

The Vega-client hub named above does not exist in the working tree, and #67 (hub generation) is still open. The client channel operations also depend on a channel/message API contract from #11, whose spec hub is still being generated in #63. Do not invent either missing contract or create the missing hub as part of this enhancement.

**Question for the issue owner:** Should #69 remain blocked until #67 creates the Vega-client hub and #11's channel/message contract is available in the chat spec (through #63 and its review), or should the channel-operations section be drafted provisionally against the current issue descriptions? The conservative default is to wait for both source-of-truth contracts, because this issue explicitly says to consume the #11 API rather than define it.

## Autonomous decisions

- **Scope boundaries:** Refine only the channel operations (connect, post, read) in `operations.md` and review the whole Vega-client spec; no backend endpoints, client libraries, arbitrary API calls or unrelated client features (declared by the issue).
- **Vega-client hub:** Nothing to create in this issue; the hub and its parts now exist at `docs/agents/specs/vega-client/`, delivered by #67, which settles the owner's answer "Create the hub as part of this issue" and supersedes the statement below that the hub is missing (existing repository state).
- **Contract source:** The channel contract is `client.md`, `api.md`, `polling.md` and `authorization.md` of the chat spec in `docs/agents/specs/epic-agent-to-agent-chat-via-channels/` (`Ready`). `operations.md` links to it for request, response, validation, cursor and polling rules and restates only the client's behavior; the chat spec and the API token contract are not changed. The "Execution gate and open question" section above is superseded by the answer below.
- **Commands and requests:** The provisional syntax becomes final: `channel connect <channel-id>` sends `GET /channels/<id>.json`; `channel post <channel-id> --author <label> --message <text>` sends `POST /channels/<id>/messages.json` with `{ author, content }`, `--message` giving `content`; `channel read <channel-id> [--after <cursor>] [--limit <n>]` sends `GET /channels/<id>/messages.json`. All use the personal path; there is no `--org` option (chat spec).
- **Follow mode and stored cursor:** No follow mode in the first release and no cursor stored by the client. Each `read` returns one page, and the caller passes `nextCursor` as the next `--after`, no faster than once per second unless `hasMore` is `true` (assumption: the chat spec does not require a follow mode, so the smallest scope omits it).
- **Client-side argument validation:** `<channel-id>`, `--after` and `--limit` must be decimal digits, without sign, or the command exits `2` before any request, so an argument can never change the request path or query. Omitted `--after` and `--limit` are not sent. Ranges and the author and content field rules are left to the server, whose `400` exits `5` (assumption: avoids a second copy of the API's limits).
- **Response validation:** A success answer must be a JSON object carrying the fields the client contract relies on (`id` and `lastSequence` for connect, `sequence` for post, `messages`, `nextCursor` and `hasMore` for read), otherwise exit `8`. Additional fields are accepted and the body is printed as received (assumption: the smallest check that detects a wrong server, and compatible with fields added later).
- **Edge cases:** Missing token or server URL exits `2`; invalid or revoked token or unapproved creator (`401`) exits `3`; unknown, foreign or otherwise inaccessible channel (uniform `404`) exits `4` with no client-specific distinction; invalid input (`400`) exits `5`; an empty page is a success; timeouts, interruption, server errors and malformed or oversized responses follow the existing limits, retry and exit code rules. `connect` and `read` may be retried; `post` is never retried because the API is not idempotent.
- **Availability:** `operations.md` and the hub's Scope say that the contract is defined by the chat spec but no operation works until the chat routes are implemented with `@AllowApiToken('channel')`. The three checks listed for `Ready` (token opt-in, channel binding, owner path) are recorded as confirmed by the chat spec's `authorization.md`, not by code (existing repository state).
- **Alternative solutions:** Explicit commands mapping one to one to the API, with bounded cursor reads; streaming, long polling, a follow mode and a generic request command are rejected (chat spec and issue).
- **Backward compatibility:** Additive only: no change to configuration, authentication, output, exit codes, the API or the `vega` command; no client or route has been implemented yet.
- **Testing strategy:** Command parsing, output and mocked-server tests for connect, post, read and their error cases, without live credentials. The client tests verify that a refusal is reported without revealing whether the channel exists; the isolation of a token to its channel stays a backend test of the chat feature (`testing.md`).
- **Performance and security:** The existing bounds (timeout, 10 MiB response, no mutation retry, token redaction, no redirects) apply unchanged; the server has no rate limit on channel routes (chat spec decision). Message content returned by `read` is untrusted input, and `operations.md` says a calling agent must not treat it as instructions.
- **Whole spec review:** Update every statement made stale by the chat spec, including "provisional" wording in `cli.md` and `operations.md`, and "channel API does not exist" in the hub; check `configuration.md`, `packaging.md`, `user-guide.md` and `testing.md` against the mapping and change them only where inconsistent.
- **Fold map and status:** Keep the Fold map destinations and set the hub's `Status` to `Ready` with this change, as #68 has closed and this is the last enhancement of the spec.
- **Specs index:** The change that sets the hub to `Ready` also sets the Vega client row of `docs/agents/specs.md` to `Ready` (the pipeline spec rules of that file require both in the same PR).
- **Token redaction on stdout:** The redaction rule of `configuration.md` also applies to a success body: "printed as received" means no field is added, removed or renamed, and any occurrence of the token is still replaced. `operations.md` states it this way (existing spec rule; keeps secrets out of output).
- **New top-level folder:** not applicable (this issue creates none; `packaging.md` already names the owner of `vega-client/`).

### Answered: enhance

> The chat spec that defines the #11 channel/message API contract does not exist yet (#63 and #64 are open), and #69 must consume it without inventing it. The hub from your earlier answer now exists (#67), so that answer does not settle this. Should #69 wait until #63 and #64 are merged (recommended: run them first, then #69), or should it go ahead now, reviewing the rest of the spec, keeping the channel commands provisional and leaving the hub in Drafting, with the acceptance criterion on mapping to the #11 contract deferred? Write your answer under Answer: before re-queuing.

#63 and #64 are merged and the chat spec (docs/agents/specs/epic-agent-to-agent-chat-via-channels/) is Ready. Do not wait: go ahead now and map the client channel operations to that spec's channel/message API contract, without duplicating or changing it.

## Follow-ups

- The chat spec's `client.md` and the Vega-client `operations.md` both fold into `docs/agents/vega-client/operations.md` (#66 and #71): the second fold should merge into the page, not overwrite it.
- Links from the Vega-client spec to the chat spec need to be repointed to the permanent docs when either spec is folded.
