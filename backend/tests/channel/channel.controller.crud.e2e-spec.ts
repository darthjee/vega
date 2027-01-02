import { ALICE, BOB, channelPath, useChannelTestApp } from './support/use-channel-test-app.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const CHANNEL = (id: number, name: string): object => ({ id, name, createdAt: expect.stringMatching(ISO_DATE) });

describe('ChannelController CRUD (e2e)', () => {
  const ctx = useChannelTestApp();

  it('answers an empty list to a user with no channel', async () => {
    await ctx.send('get', '/channels.json', ALICE).expect(200, []);
  });

  it('creates a channel owned by the caller, with a trimmed name and no message', async () => {
    const response = await ctx.send('post', '/channels.json', ALICE, { name: '  deploys \u{1F680} ' }).expect(201);

    expect(response.body).toStrictEqual(CHANNEL(response.body.id, 'deploys \u{1F680}'));
    expect(ctx.channels.rows).toEqual([
      expect.objectContaining({ userId: ctx.userId(ALICE), organizationId: null, lastSequence: 0 }),
    ]);
  });

  it('lists only the caller\'s channels, ordered by id, allowing duplicate names', async () => {
    const first = await ctx.createChannel(ALICE, 'same');
    await ctx.createChannel(BOB, 'same');
    const second = await ctx.createChannel(ALICE, 'same');

    const response = await ctx.send('get', '/channels.json', ALICE).expect(200);

    expect(response.body).toStrictEqual([CHANNEL(first, 'same'), CHANNEL(second, 'same')]);
  });

  it('shows a channel with its last sequence', async () => {
    const id = await ctx.createChannel(ALICE);
    ctx.channels.rows[0].lastSequence = 42;

    const response = await ctx.send('get', channelPath(id), ALICE).expect(200);

    expect(response.body).toStrictEqual({ ...CHANNEL(id, 'deploys'), lastSequence: 42 });
  });

  it('renames a channel, keeping its last sequence', async () => {
    const id = await ctx.createChannel(ALICE);
    ctx.channels.rows[0].lastSequence = 3;

    const response = await ctx.send('patch', channelPath(id), ALICE, { name: ' releases ' }).expect(200);

    expect(response.body).toStrictEqual(CHANNEL(id, 'releases'));
    expect(ctx.channels.rows[0]).toMatchObject({ name: 'releases', lastSequence: 3 });
  });
});
