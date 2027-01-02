# Model and migration

Create the `channels` and `channel_messages` tables and their entities.

Relies on: [Channel](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#channel), [Message](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#message),
[Field rules](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#field-rules), [Required tests](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#required-tests).

- `channels`: `id`, nullable indexed `user_id` and `organization_id`, `name` varchar(100) utf8mb4
  (not unique), `last_sequence` int default 0, `created_at`. Indexes `idx_channels_user_id` and
  `idx_channels_organization_id`. The CHECK `chk_channels_exactly_one_owner` is added with a raw
  `ALTER TABLE`, since TypeORM's MySQL driver ignores `Table#checks` (as in the todo migration).
- `channel_messages`: `id`, `channel_id` int (no foreign key), `sequence` int, `author`
  varchar(64) utf8mb4, `content` text utf8mb4, `created_at`. Unique index
  `uq_channel_messages_channel_id_sequence` on `(channel_id, sequence)`. No owner, user or token
  column, and no `updated_at`.
- `down()` drops both tables. Reuse `idColumn()` and `createdAtColumn()` from `helpers.ts`.

Tests: a fake-query-runner spec (columns, indexes, CHECK, no foreign keys, revert order) and a MySQL
integration spec (no owner or two owners rejected, duplicate `(channel_id, sequence)` rejected and
the same sequence allowed in another channel, `last_sequence` default, a multi-byte value
round-trip, revert).

## Files to Change
- `backend/src/channel/entities/channel.entity.ts` (new)
- `backend/src/channel/entities/channel-message.entity.ts` (new)
- `backend/src/database/migrations/20270101120019-channel-create-channels-and-messages.ts` (new)
- `backend/tests/database/channel-create-channels-and-messages-migration.spec.ts` (new)
- `backend/tests/database/integration/channel-create-channels-and-messages.integration-spec.ts` (new)
- `backend/tests/database/integration/test-data-source.ts` (register in `MIGRATIONS`)
- `backend/tests/database/integration/migrations-round-trip.integration-spec.ts` (add the channel
  tables to the leftover-table filter and assert both exist after a full run)
