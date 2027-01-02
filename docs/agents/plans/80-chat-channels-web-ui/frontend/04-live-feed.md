# Live feed

`ChannelMessagePoller`, a plain class like `AuthorizationRequestPoller`, with injected client, document, channel id, starting cursor and callbacks; `start(hasMore)` and `stop()`.

- Starts only after a successful initial load, from its `nextCursor`: at once if `hasMore`, else after 5 s.
- Each read uses `limit = 50`. The next one is scheduled after the previous ends: at once while `hasMore`, else after 5 s. One read in flight.
- Network error, `5xx` or any failure other than `404` or session expiry: show a notice and double the wait (10, 20, 40, 60, 60 s). A success clears the notice and restores 5 s.
- `404`: stop and show Not found. Session expiry: stop silently, with no automatic resume.
- Hidden tab: schedule nothing and clear any timer; an in-flight read is still applied. On becoming visible, read at once (also during backoff), unless a read is in flight or the poller stopped.
- `stop()` clears the timer and the `visibilitychange` listener, and later answers are ignored. The hook calls it on unmount and channel change.
- Messages go through `mergeMessages`, so nothing is duplicated.

Relies on: [Live feed](../../../specs/epic-agent-to-agent-chat-via-channels/ui.md#live-feed), [Polling](../../../specs/epic-agent-to-agent-chat-via-channels/polling.md#polling), [Message page](../../../specs/epic-agent-to-agent-chat-via-channels/polling.md#message-page)

## Files to Change
- `frontend/assets/js/utils/polling/ChannelMessagePoller.js` (new)
- `frontend/assets/js/components/resources/channels/pages/hooks/useChannel.js`: start and stop the poller
- `frontend/assets/js/components/resources/channels/pages/helpers/ChannelViewHelper.jsx`: connection notice
- `frontend/specs/assets/js/utils/polling/ChannelMessagePollerSpec.js` (new): with `jasmine.clock()` and a fake document, cover interval, single read in flight, draining, hidden and visible, stop, backoff and reset, `404`, session expiry
- `frontend/specs/assets/js/components/resources/channels/pages/helpers/ChannelViewHelperSpec.js`: notice
