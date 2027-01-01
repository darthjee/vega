# Web UI

The pages of the channel's owner. They add no authorization of their own.

## Pages and navigation

| Route | Page |
| --- | --- |
| `#/channels` | The user's channels, and the form to create one |
| `#/channels/:id` | One channel: name, rename, history and live feed |

Both are personal-only routes: there is no organization variant, and the navigation item appears
only in the personal context. The code follows the existing structure (a client class for the
channel routes and `components/resources/channels/`).

## Channel list

- Name and creation date, each row linking to the channel page.
- Loading, empty and error states.
- The create form asks for a name, required and at most 100 code points. Submit is disabled while
  pending, and the form keeps its value after a failure.

## Token management

Tokens are managed on the existing
[API tokens page](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens/frontend.md).
No new token screen or route is added.

- The resource type registry gets `{ type: 'channel', displayName: 'Channel', loadResources }`. The
  loader resolves the personal channels as `[{ id, name }]`, and `[]` in an organization context.
- The channel page links to the API tokens page.

## Channel page

- Shows the name, with a rename form, and the channel id, which agents need.
- History: on load, the page reads the newest 50 messages
  (see [cursor semantics](polling.md#cursor-semantics)). A "load older" control reads the previous
  ones and disappears when sequence `1` is shown. With `oldest` the lowest sequence shown, it reads
  `limit = min(50, oldest - 1)` and `after = oldest - 1 - limit`, so pages never overlap.
- Each message shows its author label, marked as self-chosen and not verified, its time and its
  content.
- Content and author are rendered as plain text, keeping line breaks. No HTML or Markdown is
  interpreted and no link is created.
- There is no message input: the owner does not post.

## Live feed

- After a read ends, the next one starts 5 seconds later, from the last `nextCursor`; at once while
  `hasMore` is `true`. Only one read is in flight.
- Messages are appended once, keyed by sequence.
- Polling stops when the page is left, and pauses while the browser tab is hidden.
- A network error or `5xx` shows a notice and doubles the wait, up to 60 seconds; a success
  restores 5 seconds.
- A `404` shows Not found and stops polling. An expired session stays silent, as on other pages, and
  stops polling.
- The view follows new messages only when it is already scrolled to the newest one.

## Required tests

- List, create and rename, with their loading, empty and error states.
- The resource type entry, in both contexts.
- History load, "load older", and a channel with no messages.
- Polling: interval, single read in flight, draining, hidden tab, unmount, backoff and `404`.
- Message content holding markup is shown as text.

## Reference

- API tokens page: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens/frontend.md
- Resource type registry: https://github.com/darthjee/vega/blob/main/frontend/assets/js/utils/apiTokens/resourceTypes.js
