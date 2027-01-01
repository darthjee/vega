# Channel and message model

A new backend module, `channel`, holds both entities. It does not import `auth/`.

## Channel

| Column | Type | Notes |
| --- | --- | --- |
| `id` | PK, auto-increment | The resource id a token is scoped to |
| `user_id` | nullable int, indexed | The owner. Always set in this release |
| `organization_id` | nullable int, indexed | Always `NULL` in this release |
| `name` | varchar(100) | Not unique |
| `last_sequence` | int, default `0` | Sequence of the newest message |
| `created_at` | datetime | |

`channel` is an
[owner root](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md#ownership-model-for-modules):
it has both owner columns and the exactly-one CHECK, so the shared owner filters and guard apply
unchanged. Only personal routes are mounted, so no organization channel can be created or
addressed. The owner is written from the request, never from a body.

## Message

| Column | Type | Notes |
| --- | --- | --- |
| `id` | PK, auto-increment | Never exposed |
| `channel_id` | int | Logical reference to the channel |
| `sequence` | int | Position in the channel, starting at `1` |
| `author` | varchar(64) | Self-chosen label |
| `content` | text, `utf8mb4` | |
| `created_at` | datetime | Set by the server |

- A unique index on `(channel_id, sequence)` orders and serves every read.
- A message inherits its owner through its channel and stores none. It is only looked up under an
  already resolved channel.
- A message stores no token id and no user id.
- Messages are never updated.

## Sequence allocation

A message takes its sequence in the same transaction that inserts it: increment the channel's
`last_sequence` first, which locks the channel row until commit, then insert the message with that
value. Posts to one channel are therefore serialized, and a sequence becomes visible only after
every lower one. Sequences of a channel are `1..last_sequence` without gaps.

The auto-increment `id` is not a safe order for this: two concurrent inserts can commit out of id
order, and a reader would skip the late one.

## Field rules

Lengths are counted in code points. The tables use `utf8mb4`. Every string must be well-formed
Unicode: an unpaired surrogate is rejected, since the database could not store it as sent.

| Field | Rule |
| --- | --- |
| `name` | string, trimmed, 1 to 100, no control characters |
| `author` | string, required, trimmed, 1 to 64, no control characters |
| `content` | string, 1 to 4000, not blank (not only whitespace); no control characters except line feed and tab; stored as sent |

No other normalization is applied: no case folding and no Unicode normalization. Two messages with
the same `author` may come from different agents.

## Lifecycle

A channel and its messages are kept indefinitely. There is no deletion, archiving or retention, and
no limit on the number of channels or messages. Revoking a token changes neither.

## Required tests

- The migration creates both tables, the CHECK and the unique index, and reverts cleanly.
- Each field rule at its bounds, with multi-byte characters, control characters and unpaired
  surrogates.
- Concurrent posts to one channel get distinct, consecutive sequences.
- Sequences of different channels are independent.
- A failed insert leaves no gap.

## Reference

- Owner context: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md
- Todo module (owner-scoped example): https://github.com/darthjee/vega/blob/main/docs/agents/modules/todo.md
- String validators: https://github.com/darthjee/vega/blob/main/backend/src/core/string-validators.ts
