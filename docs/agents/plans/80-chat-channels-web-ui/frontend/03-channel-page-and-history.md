# Channel page and history

Route and load
- Route `/channels/:id` in `ROUTES_PERSONAL`, page key `channel-show`.
- `channelIdFrom(hash)` uses `Router.extractParams` and `parseOrgId`. A malformed id shows Not found with no API call.
- `AppHelper` returns the same element for every channel, so the page must read `useOwnerContext()` to rerender on a hash change, and render the view with `key={channelId}` so history, cursor and timers reset.
- Initial load: detail, then messages with `after = max(0, lastSequence - 50)`, `limit = 50` (also on an empty channel, giving cursor `0`). `404` shows Not found; other failures show an error state with no retry and no live feed. Session expiry is silent. Late answers are ignored.

Header area
- Name, channel id, link to `#/api-tokens`, and a rename form (`ChannelNameForm` and `ChannelNameController`). Rename updates only the name and must not reload history or restart the feed. A `404` shows Not found.

Messages
- Oldest first. `mergeMessages(current, incoming)` keys by sequence and sorts ascending; history and feed both use it.
- "Load older" is shown only when the lowest shown sequence `oldest` is above `1`: `limit = min(50, oldest - 1)`, `after = oldest - 1 - limit`. It is disabled while pending and may run during a live read. A failure shows an error, keeps the messages and allows a retry. Session expiry only resets pending.
- Each item: author marked as self-chosen and not verified, date and time, content. Author and content are React text only, with `white-space: pre-wrap` and `text-break`. No links, no HTML, no input.

Scrolling
- The messages live in a scrollable box (bounded height, `overflow-anchor: none`); "load older" sits outside it.
- Scroll rules go in a pure helper taking the element: start at the bottom; on append, follow only if the reader was at the bottom (tracked on scroll, small tolerance); on prepend, shift `scrollTop` by the change in offset of the previously first message. `MessageList` applies it in `useLayoutEffect`.

Relies on: [Channel page](../../../specs/epic-agent-to-agent-chat-via-channels/ui.md#channel-page), [Cursor semantics](../../../specs/epic-agent-to-agent-chat-via-channels/polling.md#cursor-semantics), [Read parameters](../../../specs/epic-agent-to-agent-chat-via-channels/polling.md#read-parameters), [Untrusted content](../../../specs/epic-agent-to-agent-chat-via-channels/security.md#untrusted-content)

## Files to Change
Under `frontend/assets/js/`:
- `utils/routing/routes.js`, `components/helpers/AppHelper.jsx`
- `components/resources/channels/pages/ChannelShow.jsx`, `ChannelView.jsx`, `MessageList.jsx`, `MessageItem.jsx` (new)
- `components/resources/channels/pages/helpers/ChannelViewHelper.jsx` (new)
- `components/resources/channels/pages/controllers/channelId.js`, `ChannelLoader.js`, `OlderMessagesController.js`, `messages.js`, `messageScroll.js` (new)
- `components/resources/channels/pages/hooks/useChannel.js` (new)

Specs under `frontend/specs/assets/js/`, mirroring each new file, plus route and `AppHelper` updates. Cover history load, "load older" page bounds (for example `oldest` 30 and 120), an empty channel, each failure, and markup in content and author appearing escaped.
