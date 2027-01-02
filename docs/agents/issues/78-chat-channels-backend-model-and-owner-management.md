**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Context

Agent-to-agent chat lets a user create channels where the agents they run exchange messages with channel-scoped API tokens. This issue builds the base in the backend: the data model and the owner's management of channels.

This issue implements part of the spec for #11. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [Scope](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md#scope), [Decisions](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md#decisions), [Channel and message model](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/model.md), [Endpoints](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md#endpoints), [Controller declaration](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md#controller-declaration), [Bodies](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md#bodies), [Responses](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md#responses), [Invalidation](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md#invalidation), [Token scope](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/authorization.md#token-scope), [Route rules](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/authorization.md#route-rules)

## What to do

- Add the `channel` backend module (it does not import `auth/`), with the channel and message entities and their migration, including the CHECK and the unique index.
- Apply the field rules for names, and define those for author and content with the model.
- Add the create, list, show and rename routes on the personal path only, with strict bodies, allowlist serializers, cache classes, invalidation and the coverage-spec registration.
- Let the show route accept a `channel` token, checking both the token's scope and the channel's owner, with the uniform `404`.
- Keep the controller thin: logic belongs in the service.
- Do not add the message routes; they are a separate issue.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

## Acceptance criteria

- The migration creates both tables and reverts cleanly.
- The owner can create, list, show and rename channels. A token can only show its own channel.
- Foreign, unknown and token-inaccessible channels give the same `404`.
- No channel route is reachable under `orgs/:orgId`.
- Names, and other chat data, are never logged, and a cross-site create or rename is rejected.
- The required tests of the model, API and authorization parts that apply to these routes pass. Sequence allocation under concurrent posts is tested by the posting issue.

## Dependencies

None within this split. It consumes the existing API token contract unchanged.


## Scope boundaries

In scope: the `channel` backend module, both entities and their migration, and four routes on the personal path only: `GET` and `POST /channels.json`, `GET` and `PATCH /channels/:id.json`.

Out of scope: the message routes, sequence allocation on posting and the end-to-end flow (#79), the web UI (#80), and folding the spec into the permanent docs (#66). There is no delete route, no pagination of the channel list, no change to the API token contract and no proxy or Navi change.

The field rules for `author` and `content` are defined here, with the model, as reusable validation in the `channel` module (or `core/string-validators.ts` for the generic checks), with their own unit tests, for #79 to apply to the post body:

- `author`: string, required, trimmed, 1 to 64 code points, no control characters.
- `content`: string, 1 to 4000 code points, not only whitespace, no control characters except line feed and tab, stored as sent.
- `name`, `author` and `content` reject unpaired surrogates. No case folding or Unicode normalization.

## Edge cases

- A missing, non-string, blank or over-long `name`, and any unknown body field (owner fields included), answer `400`. The `400` is answered before the channel is looked up.
- A malformed `:id` answers the same uniform `404` as an unknown or foreign one.
- On the show route, a token must pass both checks: its `resourceId` equals the addressed channel id, and the channel exists under the token's owner. Organization tokens and tokens of another resource type answer `404`; an unknown or revoked token answers `401`.
- A `Bearer` request on the show route never falls back to the session cookie. The list, create and rename routes ignore the header, so a token-only request answers `401`.
- Names are not unique. A user with no channel gets an empty list.

## Backward compatibility

The change is additive: two new tables and a new module. No existing table, route or API token behavior changes, and the migration reverts cleanly.

## Testing strategy

- Migration: both tables, the exactly-one owner CHECK, the unique index on `(channel_id, sequence)` and the revert.
- Field rules at their bounds, with multi-byte characters, control characters and unpaired surrogates.
- Route tests for success, status codes, exact response fields, unknown fields and owner isolation.
- The access table for the four routes, with identical `404` bodies (`timestamp` aside) and a revoked token refused.
- Coverage specs: the controller is added to `KNOWN_CONTROLLERS`; cache classes, minimum roles, invalidation and the token opt-in pass. Create and rename answer `X-Cache-Invalidate: /channels`.
- No channel route is reachable under `orgs/:orgId`, logs hold no name or token, and a cross-site create or rename is rejected.
- Concurrent posting, per-channel sequence independence and gap-free failed inserts are tested by #79.

## Performance and security

The show route is the first route in the project to opt in with `@AllowApiToken()`, and the [API token security page](docs/agents/architecture/security/api-tokens.md) requires the first such route to decide a rate limit before shipping. This issue therefore records, in that page's rate limiting section, the decision already taken by the spec: **no rate limit** on channel routes in the first version, with its accepted risk (see the spec's `security.md`). It also updates the statement there that no route opts in yet.

Channel reads are indexed by `user_id` and the primary key. The unpaginated channel list is accepted by the spec. The change needs a security review (new endpoints, token authorization, user input).

## Autonomous decisions

- **Scope boundaries:** the four channel management routes and the model only; message routes, UI and spec fold stay in #79, #80 and #66 (stated by the issue and the spec).
- **Field rules for author and content:** the spec's `model.md` rules, defined here as reusable validation with unit tests and applied to requests in #79 (issue and spec).
- **Sequence allocation:** this issue only adds the `last_sequence` and `sequence` columns and the unique index; the allocation logic ships with posting in #79 (that issue states it).
- **Unpaired surrogates:** checked with a pattern valid under the backend's `ES2022` target, not `String.prototype.isWellFormed` (existing backend configuration).
- **Table names:** `channels` and `channel_messages`, with `channel_id` as a logical reference without a foreign key (assumption: names follow the `todo_lists`/`todo_items` style; the missing foreign key is the spec's).
- **Alternative solutions:** not applicable (the spec already settles ownership, access, delivery and routing).
- **Edge cases:** as listed above, following the spec's authorization and API parts.
- **Backward compatibility:** additive only (smallest scope that meets the goal).
- **Testing strategy:** the spec's required tests that apply to these routes, in the existing backend suites.
- **Rate limit record:** written to the token security page by this issue rather than by #79, because this issue ships the first token-accepting route (existing rule in `docs/agents`).
- **Performance:** no pagination, limits or caching beyond the spec's cache classes; no channel route is warmed by Navi (spec).
- **Validator placement:** generic checks (unpaired surrogates) go in `core/string-validators.ts`; the channel field rules go in the `channel` module (existing convention: shared string validators live in Core, field rules in each module's DTOs).
- **Permanent documentation:** apart from the token security page, this issue adds no permanent channel docs; folding the spec stays in #66 (the spec's fold map).
- **New top-level folder:** not applicable (the work stays in `backend/` and `docs/agents/`).

## Follow-ups

- #79 asks to record the "no rate limit" decision on the token security page; it will already be there, so #79 only needs to confirm it still covers posting.
- The spec hub and its row in `docs/agents/specs.md` still read `Ready` although the implementation issues exist; the spec conventions call for `Implementing`.
