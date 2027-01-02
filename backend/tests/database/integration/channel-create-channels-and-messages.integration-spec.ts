import type { DataSource } from 'typeorm';
import { indexNames, tableNames } from './schema-inspection.js';
import { createTestDataSource, resetDatabase, runMigrationsUpTo } from './test-data-source.js';

describe('ChannelCreateChannelsAndMessages20270101120019 (MySQL)', () => {
  let ds: DataSource;

  beforeAll(async () => {
    ds = await createTestDataSource();
  });

  beforeEach(async () => {
    await resetDatabase(ds);
    await runMigrationsUpTo(ds, 'ChannelCreateChannelsAndMessages20270101120019');
  });

  afterAll(async () => {
    await ds.destroy();
  });

  async function insertChannel(userId: number | null, organizationId: number | null, name = 'room'): Promise<number> {
    const result: { insertId: number } = await ds.query(
      'INSERT INTO channels (name, user_id, organization_id) VALUES (?, ?, ?)',
      [name, userId, organizationId],
    );
    return result.insertId;
  }

  async function insertMessage(channelId: number, sequence: number, content = 'hello'): Promise<unknown> {
    return ds.query(
      'INSERT INTO channel_messages (channel_id, sequence, author, content) VALUES (?, ?, ?, ?)',
      [channelId, sequence, 'agent', content],
    );
  }

  it.each([
    ['no owner', null, null],
    ['both owners', 1, 1],
  ])('rejects a channel with %s', async (_label, userId, organizationId) => {
    await expect(insertChannel(userId, organizationId)).rejects.toThrow(/chk_channels_exactly_one_owner/);
  });

  it('defaults last_sequence to 0', async () => {
    await insertChannel(1, null);

    const [row]: Array<{ sequence: number }> = await ds.query('SELECT last_sequence AS sequence FROM channels');
    expect(Number(row.sequence)).toBe(0);
  });

  it('rejects a duplicate sequence in a channel and allows it in another one', async () => {
    const first = await insertChannel(1, null);
    const second = await insertChannel(1, null);
    await insertMessage(first, 1);

    await expect(insertMessage(first, 1)).rejects.toThrow(/uq_channel_messages_channel_id_sequence/);
    await expect(insertMessage(second, 1)).resolves.toBeDefined();
  });

  it('stores multi-byte values as sent', async () => {
    const text = '\u{1F600} \u00E9 \u6F22';
    const channelId = await insertChannel(1, null, text);
    await insertMessage(channelId, 1, text);

    const [channel]: Array<{ name: string }> = await ds.query('SELECT name FROM channels');
    const [message]: Array<{ content: string }> = await ds.query('SELECT content FROM channel_messages');
    expect([channel.name, message.content]).toEqual([text, text]);
  });

  it('declares the indexes and reverts cleanly', async () => {
    expect(await indexNames(ds, 'channels')).toEqual([
      'idx_channels_organization_id',
      'idx_channels_user_id',
      'PRIMARY',
    ]);
    expect(await indexNames(ds, 'channel_messages')).toEqual([
      'PRIMARY',
      'uq_channel_messages_channel_id_sequence',
    ]);

    await ds.undoLastMigration();

    expect((await tableNames(ds)).filter((name) => name.startsWith('channel'))).toEqual([]);
  });
});
