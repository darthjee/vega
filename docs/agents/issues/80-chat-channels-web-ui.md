**Spec hub:** [docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md](docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md)

## Description

The owner follows the conversation in the web application: a list of channels, and a page per channel with the history and a polled live feed.

This issue implements part of the spec for #11. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins.

**Implements:** [Web UI](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/ui.md), [Cursor semantics](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/polling.md#cursor-semantics), [Untrusted content](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/security.md#untrusted-content)

## Solution

- Add the `#/channels` and `#/channels/:id` pages, personal context only, with their navigation item and client class.
- Register the `channel` resource type on the existing API tokens page, and link to that page from the channel page. Add no new token screen.
- Show the history with "load older", and the live feed with its polling, backoff and stop rules.
- Render author and content as plain text. There is no message input.
- Carry the `**Implements:**` links above to the hub sections this issue implements.

## Acceptance criteria

- The owner can list, create and rename channels, and create and revoke channel tokens on the API tokens page.
- The channel page shows history and new messages without duplicates or overlapping pages.
- Message content holding markup is shown as text.
- The required tests of the web UI part pass, against a mocked API.

## Dependencies

Blocked by the issue "Chat channels: token posting and cursor polling".

## Scope

- Frontend only. The channel routes already exist (the blocking issue is merged), so no backend, proxy or Navi change is needed.
- Out of scope: message input, deletion or editing, organization channels, a new token screen, and preselecting the channel on the API tokens page.
- Update the permanent doc `docs/agents/modules/auth/api-tokens/frontend.md`, which says no resource type is registered. Folding the spec into `docs/agents/modules/channels/` stays with the fold issue (#66).

## Edge cases

- **Message order and scrolling:** the history is shown oldest first, with the newest message at the bottom. The initial load shows the newest message.
- **Logged-out visitor:** the channel pages add no gate of their own. A request refused for lack of a session opens the login modal and the page stays silent, as on other pages. A session awaiting approval is covered by the existing awaiting-approval view.
- **Initial load:** read the channel detail, then the messages with `after = max(0, lastSequence - 50)` and `limit = 50`. On an empty channel the live feed starts from cursor `0` and "load older" is not shown. Messages posted between the two reads arrive through `hasMore` draining.
- **Initial load failure:** `404` shows Not found. Any other failure shows an error state with no automatic retry, and the live feed does not start.
- **Route id:** a malformed id in `#/channels/:id` shows Not found without calling the API. Moving from one channel to another resets the history, the cursor and the timers.
- **Load older:** disabled while its request is pending. A failure shows an error, keeps the shown messages and allows another try. Prepended messages do not move the reader's scroll position.
- **Late answers:** answers arriving after the page is left, or for a previously shown channel, are ignored.
- **Hidden tab:** no new read is scheduled while hidden. A read already in flight is applied. When the tab is visible again, the next read starts at once.
- **Channel loader:** in a personal context where the list request resolves nothing (expired session), the resource type loader resolves `[]`.
- **Route under an organization:** `#/orgs/:orgId/channels` is not a route and falls back as any unknown path does. Switching context from a channel page lands on the new context's landing page.

## Testing

Jasmine specs against a mocked API, covering the "Required tests" list of the hub's web UI part plus the edge cases above. Existing specs that expect an empty resource type registry or the current navigation are updated. Everything runs through Docker Compose.

## Performance and security

- Author and content are rendered only as React text, with line breaks kept and long unbroken strings wrapped. No raw HTML injection is used.
- Polling follows the hub's interval, single-read and backoff rules. The frontend adds no authorization of its own.

## Backward compatibility

The API tokens page now has a registered type, so it shows the create form instead of the "no resource can be given a token yet" explanation. In an organization context the form offers the `Channel` type with no resources, so nothing can be submitted. No API or data changes.

## Autonomous decisions

- **Scope boundaries:** frontend pages, client class, navigation item, resource type entry and the API tokens doc update; spec folding stays with #66 (the hub names the fold issue).
- **Alternative solutions:** not applicable (the hub already fixes polling over streaming and reuse of the API tokens page).
- **Routes:** `/channels` and `/channels/:id` are registered as personal-only routes, with no context section row (hub: personal only, no organization variant).
- **Navigation item:** a top-level "Channels" link beside "To-do", shown only when logged in, approved and in the personal context (assumption: follows the existing To-do link).
- **Initial history read:** channel detail followed by a read of the newest 50 (hub: cursor semantics).
- **Load older and the live feed:** "load older" may run while a live read is in flight; the single-read rule applies to the live feed, and messages are keyed by sequence (assumption: smallest implementation that cannot duplicate messages).
- **Other live feed errors:** any failure other than `404` or an expired session is handled like a network error, with a notice and backoff (assumption: the hub names only network and `5xx`, and retrying with backoff is harmless).
- **Initial load errors:** error state with no automatic retry (follows the other pages).
- **After creating a channel:** the owner stays on the list and the new row is appended without refetching (follows the API tokens page).
- **Rename form:** same name rules, pending and failure behavior as the create form; a `404` shows Not found (follows the create form rules of the hub).
- **Dates:** date and time in the browser's locale (follows the API tokens page).
- **Edge cases:** settled as listed under "Edge cases" (assumption: smallest behavior consistent with the hub and existing pages).
- **Backward compatibility:** the API tokens page change is intended by the hub; no API or data change.
- **Testing strategy:** Jasmine specs against a mocked API through Docker Compose (hub: testing).
- **Performance and security:** plain-text rendering and the hub's polling rules; no message cap or list virtualization (assumption: the hub asks for neither).
- **Message order:** oldest first, newest at the bottom, with the view at the newest message after the initial load (assumption: "load older" prepends and the hub's follow rule expects a newest end to scroll to).
- **Logged-out and unapproved visitors:** handled by the existing client session recovery and awaiting-approval view, with no new gate (follows the existing API tokens page).
- **Feed after an expired session:** polling stays stopped; reopening the page starts it again, with no automatic resume (hub: an expired session stops polling).
- **New top-level folder:** not applicable (all changes are under `frontend/` and `docs/agents/`).

## Follow-ups

- The live feed and history keep every loaded message in the page; very long channels may later need a cap or virtualization.
