import { ALICE, messagesPath, useChannelTestApp } from './support/use-channel-test-app.js';

interface Page {
  messages: Array<{ sequence: number }>;
  nextCursor: number;
  hasMore: boolean;
}

describe('Channel message reading (e2e)', () => {
  const ctx = useChannelTestApp();
  let id: number;
  let token: string;

  beforeEach(async () => {
    id = await ctx.createChannel(ALICE);
    ({ token } = await ctx.issueToken(ALICE, id));
  });

  const postMany = async (count: number): Promise<void> => {
    for (let index = 0; index < count; index++) {
      await ctx.post(id, token).expect(201);
    }
  };

  const read = async (query = ''): Promise<Page & { sequences: number[] }> => {
    const response = await ctx.bearer('get', `${messagesPath(id)}${query}`, token).expect(200);
    const page = response.body as Page;

    return { ...page, sequences: page.messages.map(({ sequence }) => sequence) };
  };

  it('answers an empty page on an empty channel', async () => {
    await ctx.bearer('get', messagesPath(id), token).expect(200, { messages: [], nextCursor: 0, hasMore: false });
  });

  it('returns exactly the public fields', async () => {
    await postMany(1);

    const page = await ctx.send('get', messagesPath(id), ALICE).expect(200);

    expect(page.body).toEqual({
      messages: [{ sequence: 1, author: 'agent', content: 'hello', createdAt: expect.any(String) }],
      nextCursor: 1,
      hasMore: false,
    });
  });

  it('pages in ascending sequence, replaying an old cursor', async () => {
    await postMany(5);

    const first = { sequences: [1, 2], nextCursor: 2, hasMore: true };

    await expect(read('?limit=2')).resolves.toMatchObject(first);
    await expect(read('?after=2&limit=2')).resolves.toMatchObject({ sequences: [3, 4], nextCursor: 4, hasMore: true });
    await expect(read('?after=4&limit=2')).resolves.toMatchObject({ sequences: [5], nextCursor: 5, hasMore: false });
    await expect(read('?after=0&limit=2')).resolves.toMatchObject(first);
    await expect(read('?after=3&limit=2')).resolves.toMatchObject({ sequences: [4, 5], hasMore: false });
  });

  it('defaults to 50 messages and accepts up to 100', async () => {
    await postMany(51);

    await expect(read()).resolves.toMatchObject({ nextCursor: 50, hasMore: true });
    await expect(read('?limit=100')).resolves.toMatchObject({ nextCursor: 51, hasMore: false });
    await expect(read('?limit=1')).resolves.toMatchObject({ sequences: [1] });
  });

  it.each([5, 2147483647])('answers an empty page keeping the cursor %s', async (after) => {
    await postMany(5);

    await expect(read(`?after=${after}`)).resolves.toMatchObject({ messages: [], nextCursor: after, hasMore: false });
  });

  it('shows a message posted between two reads in the second one', async () => {
    await postMany(1);
    const { nextCursor } = await read();
    await postMany(1);

    await expect(read(`?after=${nextCursor}`)).resolves.toMatchObject({ sequences: [2], nextCursor: 2 });
  });

  it.each([
    'after=',
    'after=-1',
    'after=+1',
    'after=01',
    'after=1.5',
    'after=1e3',
    'after=abc',
    'after=%201',
    'after=2147483648',
    'after=1&after=2',
    'after[]=1',
    'limit=0',
    'limit=101',
    'limit=-1',
    'limit=010',
    'limit=',
    'limit=1&limit=1',
    'before=1',
    'after=1&cursor=2',
    'constructor=1',
    '__proto__=1',
    'toString=1',
    '=1',
  ])('answers 400 to ?%s, before the channel lookup', async (query) => {
    for (const path of [messagesPath(id), messagesPath(999999)]) {
      const response = await ctx.bearer('get', `${path}?${query}`, token).expect(400);

      expect(response.body.error.code).toBe('VALIDATION_FAILED');
    }
  });
});
