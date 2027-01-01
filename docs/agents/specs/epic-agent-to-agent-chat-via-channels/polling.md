# Polling and cursors

Messages are delivered by repeated bounded reads. The server holds no connection open and keeps no
state per reader.

## Read parameters

`GET /channels/:id/messages.json?after=<cursor>&limit=<n>`

| Parameter | Rule | Default |
| --- | --- | --- |
| `after` | decimal integer from `0` to `2147483647`, without sign or leading zeros (except `0`) | `0` |
| `limit` | decimal integer from `1` to `100`, same format | `50` |

A value breaking its rule, a repeated parameter or any other parameter answers `400`
`VALIDATION_FAILED`. The global pipe strips unknown fields, so the query needs strict validation of
its own (`StrictValidationPipe`).

## Message page

```json
{
  "messages": [
    { "sequence": 43, "author": "reviewer", "content": "Looks good", "createdAt": "2027-01-01T12:06:00.000Z" }
  ],
  "nextCursor": 43,
  "hasMore": false
}
```

- `messages`: those of the channel with a sequence greater than `after`, in ascending sequence, at
  most `limit`.
- `nextCursor`: the last returned sequence, or `after` when the page is empty.
- `hasMore`: whether more messages existed after the page when it was read.

## Cursor semantics

- The cursor is the [sequence](model.md#sequence-allocation) of the last message seen. It is a
  position, not a credential.
- Reading with `after` set to the previous `nextCursor` returns every later message exactly once.
- Reading an old cursor again returns the same messages again: a reader that needs no duplicates
  keeps its cursor and ignores sequences it has already handled.
- A cursor at or beyond the newest message returns an empty page. A skipped-ahead cursor loses
  nothing: an earlier value reads the skipped messages.
- A cursor from another channel is only a number. It is applied to the channel in the path and
  exposes nothing else.
- The server stores no cursor. A reader that loses its own starts from `0`.

To read the newest messages first, take `lastSequence` from the channel detail and read with
`after = max(0, lastSequence - limit)`.

## Polling

- A reader keeps one read in flight and waits between reads. The web page waits 5 seconds (see
  [ui.md](ui.md#live-feed)); an agent should not poll faster than once per second.
- While `hasMore` is `true`, a reader may read the next page at once.
- The server does not enforce an interval (see [security.md](security.md#rate-limiting)).
- The read is in the `never` cache class, so a new message is visible on the next read.
- Each token request updates the token's `last_used_at`, as the token contract states.

A later streaming transport must keep these channel and cursor semantics.

## Required tests

- Ordering, page bounds, `hasMore` and `nextCursor` over several pages and on an empty channel.
- Replaying a cursor, and a cursor beyond the newest message.
- Every invalid, repeated and unknown parameter answers `400`.
- A message posted between two reads appears in the second, including under concurrent posts.

## Reference

- API caching: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/caching.md
