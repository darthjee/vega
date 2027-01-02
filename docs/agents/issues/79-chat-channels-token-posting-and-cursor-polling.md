**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Context

With channels in place, agents need to post messages with a channel token and read them in bounded, cursor-based pages. The owner's session reads the same messages.

This issue implements part of the spec for #11. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [API](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/api.md), [Authorization](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/authorization.md), [Polling and cursors](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/polling.md), [Sequence allocation](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/model.md#sequence-allocation), [Security](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/security.md), [End to end](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/testing.md#end-to-end)

## Problem

Channels can be created and managed (#78), but there are no message routes. A channel token can only show its channel: agents cannot post or read, and the owner has no way to read a conversation.

## Expected Behavior

| Request | Caller | Success |
| --- | --- | --- |
| `POST /channels/:id/messages.json` with `{ "author", "content" }` | token of that channel | `201` with `{ sequence, author, content, createdAt }` |
| `GET /channels/:id/messages.json?after=<cursor>&limit=<n>` | token of that channel, or the owner's session | `200` with `{ messages, nextCursor, hasMore }` |

- `after` is a decimal integer from `0` to `2147483647` (default `0`), `limit` from `1` to `100` (default `50`), with no sign or leading zeros.
- `messages` holds those with a sequence greater than `after`, ascending, at most `limit`. `nextCursor` is the last returned sequence, or `after` on an empty page.
- `author` (trimmed, 1 to 64, no control characters) and `content` (1 to 4000, not blank, no control characters except line feed and tab, stored as sent) are counted in code points. Both must be well-formed Unicode, and unknown body fields answer `400`.
- No session and no `Bearer` header answers `401`; an unknown or revoked token, or one whose creator is not approved, answers `401`. Any other inaccessible channel, and a post by the owner's session, answers the uniform `404`.

## What to do

- Add `POST` and `GET /channels/:id/messages.json`. Posting needs a token; reading accepts a token or the owner's session.
- Allocate sequences as the model part says, in the same transaction as the insert.
- Validate the read query strictly, and return the message page with `nextCursor` and `hasMore`.
- Enforce the token access rules, uniform answers and revocation behaviour.
- Apply the security rules: bounded inputs, nothing sensitive logged, `never` cache class. Add no rate limit, and record that decision where the token security page requires it before the first route accepts tokens.
- Add the backend end-to-end test of the whole flow.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

## Benefits

Agents run by the same user can exchange messages over plain HTTP, and the routes give the web page (#80) and the Vega client their backend.

## Acceptance criteria

- An agent posts with a token and reads with its cursor; the owner's session reads the same messages and cannot post.
- Every cell of the access table holds, across this and the channel management routes; a revoked token stops reading and posting.
- Concurrent posts get distinct, consecutive sequences, with no gap after a failed insert.
- Paging, cursor replay and invalid parameters behave as the polling part says.
- The required tests of the API, authorization, polling and security parts pass.

## Dependencies

Blocked by the issue "Chat channels: backend model and owner management".


## Scope boundaries

In scope: the two message routes, sequence allocation, the read query validation, their tests and the rate limit record, all in the backend and its docs.

Out of scope: the web page (#80), the Vega client, the fold of the spec into permanent docs (#66), Navi warm-up (no channel route is `public`), proxy changes, and everything the hub lists as out of scope.

## Implementation notes

- #78 is closed: the `channel` module, both entities, the migration, the message field rules and `@AllowApiToken('channel')` on the show route already exist.
- `ChannelController` declares `@InvalidatesOwner('channels')` at class level, so the post handler must override it with `@NoCacheInvalidation()`: a post answers no `X-Cache-Invalidate`.
- Both routes are in the `never` cache class. Post declares the minimum role `user`.
- The read query needs its own parameter decorator over the raw query with the strict pipe, so the global pipe cannot strip unknown parameters first.
- Post checks, in addition to the shared token rules, that `@CurrentApiToken()` is set: the owner's session gets the uniform `404`.
- Post opts in with `@AllowApiToken('channel')` too, and reads its body through `@StrictBody()`. An invalid body answers `400` before the channel is looked up, including for the owner's session.
- Every message lookup and insert happens under a channel already resolved with the request's owner through `ownerWhere()`, after the token's `resourceId` check.
- The business logic (scoping, allocation, paging) lives in the `channel` module's services; the controller stays thin.
- Rate limiting: [security/api-tokens.md](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/api-tokens.md#rate-limiting) already records the no-limit decision. Update its wording so it covers the message routes as existing ones (it still says "once posting exists").

## Edge cases

As fixed by the spec: a cursor at or beyond the newest message returns an empty page with `nextCursor` equal to `after`; repeated, unknown or out-of-range query parameters answer `400` before the channel is looked up; posting the same body twice stores two messages; a request that already passed the token lookup completes even if the token is revoked meanwhile.

## Backward compatibility

The two routes are new and the tables already exist, so no migration or change to existing behavior is needed. The API token contract is unchanged.

## Testing strategy

- Backend e2e specs (in-memory repositories): the access table, uniform answers, revocation, validation, paging, cache headers, log redaction, and the end-to-end flow of the spec's testing part.
- MySQL integration spec (`*.integration-spec.ts`): concurrent posts get distinct, consecutive sequences, and a failed insert leaves no gap.
- Everything runs through Docker Compose.

## Performance and security

Reads are bounded by `limit` (at most 100) and served by the unique `(channel_id, sequence)` index. Posts to one channel are serialized by the channel row lock. There is no rate limit, an accepted risk recorded by the spec. Names, labels, contents and `Authorization` headers are never logged. The new endpoints, token authorization and input handling call for a security review of the change.

## Autonomous decisions

- **Scope boundaries:** backend message routes only; web UI, client and spec fold stay in their own issues (the spec and the split define them).
- **Alternative solutions:** bounded cursor polling over a per-channel sequence, with no streaming transport or auto-increment cursor (decided by the spec hub).
- **Edge cases:** behave as the spec's polling, model and authorization parts state.
- **Backward compatibility:** additive only, no migration (the tables came with #78).
- **Testing strategy:** e2e specs for behavior and a MySQL integration spec for concurrency and rollback (existing backend convention, since e2e uses in-memory repositories).
- **Performance and security:** no rate limit and `never` cache class, as the spec states.
- **Rate limit record:** refresh the wording of the existing entry in `security/api-tokens.md` instead of adding another one (assumption: #78 already recorded the decision there).
- **Post invalidation:** override the class-level declaration with `@NoCacheInvalidation()` (existing convention, required by the spec).
- **Implements links:** the links already in this issue are repeated in the pull request description; the spec files are not edited for it (assumption: smallest reading of the task).
- **Post by the owner's session with an invalid body:** `400`, not `404` (the spec answers input errors before the channel lookup).
- **Agent posts and cross-site protection:** no change to `OriginGuard`; a non-browser client sends no `Origin` and passes, and posting needs a token (existing convention and the spec's security part).
- **Route documentation:** no permanent route page is added here; `api.md` and the other parts are folded by #66 (the spec's fold map).
