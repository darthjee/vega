import type { Table } from 'typeorm';
import { asQueryRunner, fakeQueryRunner } from './fake-query-runner.js';
import { ChannelCreateChannelsAndMessages20270101120019 } from '../../src/database/migrations/20270101120019-channel-create-channels-and-messages.js';

describe('ChannelCreateChannelsAndMessages20270101120019', () => {
  const migration = new ChannelCreateChannelsAndMessages20270101120019();

  async function createdTables(): Promise<Table[]> {
    const runner = fakeQueryRunner();
    await migration.up(asQueryRunner(runner));
    return (runner.createTable.mock.calls as Array<[Table, boolean]>).map(([table]) => table);
  }

  function columns(table: Table): unknown[] {
    return table.columns.map((c) => [c.name, c.type, c.length, c.isNullable, c.charset]);
  }

  describe('up', () => {
    it('creates channels, adds its owner CHECK, then creates channel_messages, only if they do not exist', async () => {
      const runner = fakeQueryRunner();

      await migration.up(asQueryRunner(runner));

      expect(runner.calls).toEqual(['createTable', 'query', 'createTable']);
      const calls = runner.createTable.mock.calls as Array<[Table, boolean]>;
      expect(calls.map(([table, ifNotExist]) => [table.name, ifNotExist])).toEqual([
        ['channels', true],
        ['channel_messages', true],
      ]);
    });

    it('creates channels with nullable owners, a utf8mb4 name and last_sequence defaulting to 0', async () => {
      const [table] = await createdTables();

      expect(columns(table)).toEqual([
        ['id', 'int', '', false, undefined],
        ['user_id', 'int', '', true, undefined],
        ['organization_id', 'int', '', true, undefined],
        ['name', 'varchar', '100', false, 'utf8mb4'],
        ['last_sequence', 'int', '', false, undefined],
        ['created_at', 'datetime', '', false, undefined],
      ]);
      expect(table.columns[0].isPrimary).toBe(true);
      expect(table.columns[4].default).toBe(0);
    });

    it('indexes both owner columns, without making the name unique', async () => {
      const [table] = await createdTables();

      expect(table.indices.map((i) => [i.name, i.columnNames, i.isUnique])).toEqual([
        ['idx_channels_user_id', ['user_id'], false],
        ['idx_channels_organization_id', ['organization_id'], false],
      ]);
      expect(table.uniques).toEqual([]);
    });

    it('adds a CHECK that exactly one owner is set', async () => {
      const runner = fakeQueryRunner();

      await migration.up(asQueryRunner(runner));

      expect(runner.query).toHaveBeenCalledTimes(1);
      expect(runner.query).toHaveBeenCalledWith(
        'ALTER TABLE `channels` ADD CONSTRAINT `chk_channels_exactly_one_owner` ' +
        'CHECK ((`user_id` IS NULL) <> (`organization_id` IS NULL))',
      );
    });

    it('creates channel_messages with no owner, user, token or updated_at column', async () => {
      const [, table] = await createdTables();

      expect(columns(table)).toEqual([
        ['id', 'int', '', false, undefined],
        ['channel_id', 'int', '', false, undefined],
        ['sequence', 'int', '', false, undefined],
        ['author', 'varchar', '64', false, 'utf8mb4'],
        ['content', 'text', '', false, 'utf8mb4'],
        ['created_at', 'datetime', '', false, undefined],
      ]);
    });

    it('makes (channel_id, sequence) unique', async () => {
      const [, table] = await createdTables();

      expect(table.indices.map((i) => [i.name, i.columnNames, i.isUnique])).toEqual([
        ['uq_channel_messages_channel_id_sequence', ['channel_id', 'sequence'], true],
      ]);
    });

    it('declares no foreign key', async () => {
      const tables = await createdTables();

      expect(tables.flatMap((table) => table.foreignKeys)).toEqual([]);
    });
  });

  describe('down', () => {
    it('drops channel_messages, then channels', async () => {
      const runner = fakeQueryRunner();

      await migration.down(asQueryRunner(runner));

      expect(runner.calls).toEqual(['dropTable', 'dropTable']);
      expect(runner.dropTable).toHaveBeenNthCalledWith(1, 'channel_messages', true, true, true);
      expect(runner.dropTable).toHaveBeenNthCalledWith(2, 'channels', true, true, true);
    });
  });
});
