import type { DataSource, Repository } from 'typeorm';
import { ChannelMessageService } from '../../../src/channel/channel-message.service.js';
import { ChannelService } from '../../../src/channel/channel.service.js';
import { ChannelMessage } from '../../../src/channel/entities/channel-message.entity.js';
import { Channel } from '../../../src/channel/entities/channel.entity.js';
import type { OwnerScope } from '../../../src/core/owner-context.js';
import { createTestDataSource, resetDatabase } from '../../database/integration/test-data-source.js';

const OWNER: OwnerScope = { kind: 'user', userId: 1 };
const POSTS = 12;

describe('ChannelMessageService (MySQL)', () => {
  let ds: DataSource;
  let channels: Repository<Channel>;
  let messages: Repository<ChannelMessage>;
  let channelService: ChannelService;
  let service: ChannelMessageService;

  beforeAll(async () => {
    ds = await createTestDataSource();
    await resetDatabase(ds);
    await ds.runMigrations();

    channels = ds.getRepository(Channel);
    messages = ds.getRepository(ChannelMessage);
    channelService = new ChannelService(channels);
    service = new ChannelMessageService(channelService, messages);
  });

  afterAll(async () => {
    await ds.destroy();
  });

  const post = (channel: Channel, content = 'hello', author = 'agent'): Promise<ChannelMessage> =>
    service.postMessage(OWNER, channel.id, { author, content }, channel.id);

  const read = (channel: Channel, after = 0): ReturnType<ChannelMessageService['readMessages']> =>
    service.readMessages(OWNER, channel.id, { after, limit: 100 });

  const oneTo = (count: number): number[] => Array.from({ length: count }, (_, index) => index + 1);

  it('gives concurrent posts distinct, consecutive sequences, per channel', async () => {
    const first = await channelService.createChannel(OWNER, 'first');
    const second = await channelService.createChannel(OWNER, 'second');

    const posted = await Promise.all(oneTo(POSTS).map(() => post(first)));
    await Promise.all([post(second), post(second)]);

    expect(posted.map(({ sequence }) => sequence).sort((a, b) => a - b)).toEqual(oneTo(POSTS));
    expect((await read(first)).messages.map(({ sequence }) => sequence)).toEqual(oneTo(POSTS));
    expect((await read(second)).messages.map(({ sequence }) => sequence)).toEqual(oneTo(2));
    expect((await channels.findOneByOrFail({ id: first.id })).lastSequence).toBe(POSTS);
  });

  it('shows a reader polling during concurrent posts every message exactly once', async () => {
    const channel = await channelService.createChannel(OWNER, 'polled');
    const seen: number[] = [];
    let cursor = 0;
    const poll = async (): Promise<void> => {
      const page = await read(channel, cursor);
      seen.push(...page.messages.map(({ sequence }) => sequence));
      cursor = page.nextCursor;
    };

    const posting = Promise.all(oneTo(POSTS).map(() => post(channel)));
    for (let round = 0; round < POSTS; round++) {
      await poll();
    }
    await posting;
    await poll();

    expect(seen).toEqual(oneTo(POSTS));
  });

  it('leaves no gap after a failed insert', async () => {
    const channel = await channelService.createChannel(OWNER, 'rollback');
    await post(channel);

    // Bypasses the field rules: the column is too short, so the insert fails after the increment.
    await expect(post(channel, 'hello', 'a'.repeat(65))).rejects.toThrow(/Data too long/);

    expect((await channels.findOneByOrFail({ id: channel.id })).lastSequence).toBe(1);
    await expect(post(channel)).resolves.toHaveProperty('sequence', 2);
  });

  it('stores the content as sent and returns the stored creation date', async () => {
    const channel = await channelService.createChannel(OWNER, 'unicode');
    const content = ' 😀\n\tline ';

    const posted = await post(channel, content);
    const [stored] = (await read(channel)).messages;

    expect(stored.content).toBe(content);
    expect(posted.createdAt).toEqual(stored.createdAt);
  });
});
