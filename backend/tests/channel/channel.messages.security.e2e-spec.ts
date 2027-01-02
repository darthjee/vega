import type request from 'supertest';
import { ALICE, channelPath, member, messagesPath, useChannelTestApp } from './support/use-channel-test-app.js';
import { clearConsoleSpies, createConsoleSpies, restoreConsoleSpies } from '../core/console-spies.test-support.js';

const AUTHOR = 'very-secret-author';
const CONTENT = 'very-secret-content';

function expectSkipCache(response: request.Response): void {
  expect(response.headers['x-skip-cache']).toBe('true');
  expect(response.headers['x-cache-allow']).toBeUndefined();
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.headers['x-cache-invalidate']).toBeUndefined();
}

describe('Channel messages security and flow (e2e)', () => {
  const consoleSpies = createConsoleSpies();
  const writes: jest.SpyInstance[] = [process.stdout, process.stderr].map((stream) => jest.spyOn(stream, 'write'));
  const ctx = useChannelTestApp();

  const logged = (): string =>
    JSON.stringify([
      ...Object.values(consoleSpies).map((spy) => spy.mock.calls),
      ...writes.map((spy) => spy.mock.calls.map(([chunk]) => String(chunk))),
    ]);

  beforeEach(() => {
    clearConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockClear());
  });

  afterAll(() => {
    restoreConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockRestore());
  });

  it('never caches a post or a read, and invalidates nothing', async () => {
    const id = await ctx.createChannel(ALICE);
    const { token } = await ctx.issueToken(ALICE, id);

    expectSkipCache(await ctx.post(id, token).expect(201));
    expectSkipCache(await ctx.bearer('get', messagesPath(id), token).expect(200));
    expectSkipCache(await ctx.send('get', messagesPath(id), ALICE).expect(200));
  });

  it('logs no author, content or token', async () => {
    const id = await ctx.createChannel(ALICE);
    const { token } = await ctx.issueToken(ALICE, id);
    const body = { author: AUTHOR, content: CONTENT };

    await ctx.post(id, token, body).expect(201);
    await ctx.post(id, token, { ...body, extra: true }).expect(400);
    await ctx.post(999999, token, body).expect(404);
    await ctx.send('post', messagesPath(id), ALICE, body).expect(404);
    await ctx.bearer('post', messagesPath(id), 'unknown', body).expect(401);
    await ctx.bearer('get', messagesPath(id), token).expect(200);

    expect(logged()).toContain(messagesPath(id));
    expect(logged()).not.toContain(AUTHOR);
    expect(logged()).not.toContain(CONTENT);
    expect(logged()).not.toContain(token);
  });

  it('covers the whole flow: channel, token, post, read, owner feed and revocation', async () => {
    const id = await ctx.createChannel(ALICE);
    const { id: tokenId, token } = await ctx.issueToken(ALICE, id);

    await ctx.bearer('get', channelPath(id), token).expect(200);
    const posted = await ctx.post(id, token, { author: 'build-agent', content: 'Deploy finished' }).expect(201);
    const agentPage = await ctx.bearer('get', `${messagesPath(id)}?after=0`, token).expect(200);
    const { nextCursor } = agentPage.body as { nextCursor: number };

    expect(agentPage.body).toEqual({ messages: [posted.body], nextCursor: 1, hasMore: false });
    await ctx.bearer('get', `${messagesPath(id)}?after=${nextCursor}`, token)
      .expect(200, { messages: [], nextCursor, hasMore: false });
    await ctx.send('get', messagesPath(id), ALICE).expect(200, agentPage.body);

    await ctx.send('delete', member(null, tokenId), ALICE).expect(204);

    await ctx.bearer('get', messagesPath(id), token).expect(401);
    await ctx.post(id, token).expect(401);
    await ctx.send('get', messagesPath(id), ALICE).expect(200, agentPage.body);
  });
});
