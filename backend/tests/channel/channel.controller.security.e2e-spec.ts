import type request from 'supertest';
import { ALICE, ALICE_ORG, channelPath, useChannelTestApp } from './support/use-channel-test-app.js';
import { clearConsoleSpies, createConsoleSpies, restoreConsoleSpies } from '../core/console-spies.test-support.js';

const CROSS_SITE = { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://evil.example' };
const NAME = 'very-secret-channel-name';

function expectSkipCache(response: request.Response): void {
  expect(response.headers['x-skip-cache']).toBe('true');
  expect(response.headers['x-cache-allow']).toBeUndefined();
  expect(response.headers['cache-control']).toBe('no-store');
}

describe('ChannelController security (e2e)', () => {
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

  describe('cache headers', () => {
    it('marks the list user-scoped', async () => {
      const response = await ctx.send('get', '/channels.json', ALICE).expect(200);

      expect(response.headers['x-cache-allow']).toBe('true');
      expect(response.headers['x-skip-cache']).toBeUndefined();
      expect(response.headers['cache-control']).toBe('private, no-store');
      expect(response.headers['x-cache-invalidate']).toBeUndefined();
    });

    it('never caches a show, by session or by token', async () => {
      const id = await ctx.createChannel(ALICE);
      const { token } = await ctx.issueToken(ALICE, id);

      expectSkipCache(await ctx.send('get', channelPath(id), ALICE).expect(200));
      expectSkipCache(await ctx.bearer('get', channelPath(id), token).expect(200));
    });

    it('invalidates the owner\'s channels on create and rename', async () => {
      const created = await ctx.send('post', '/channels.json', ALICE, { name: 'a' }).expect(201);
      const renamed = await ctx.send('patch', channelPath(created.body.id), ALICE, { name: 'b' }).expect(200);

      for (const response of [created, renamed]) {
        expectSkipCache(response);
        expect(response.headers['x-cache-invalidate']).toBe('/channels');
      }
    });
  });

  it('mounts no channel route under an organization', async () => {
    const id = await ctx.createChannel(ALICE);
    const collection = `/orgs/${ALICE_ORG}/channels.json`;
    const single = `/orgs/${ALICE_ORG}${channelPath(id)}`;

    await ctx.send('get', collection, ALICE).expect(404);
    await ctx.send('post', collection, ALICE, { name: 'org' }).expect(404);
    await ctx.send('get', single, ALICE).expect(404);
    await ctx.send('patch', single, ALICE, { name: 'org' }).expect(404);
    expect(ctx.channels.rows.map(({ name }) => name)).toEqual(['deploys']);
  });

  it('rejects a cross-site create or rename', async () => {
    const id = await ctx.createChannel(ALICE);

    await ctx.send('post', '/channels.json', ALICE, { name: 'forged' }).set(CROSS_SITE).expect(403);
    await ctx.send('patch', channelPath(id), ALICE, { name: 'forged' }).set(CROSS_SITE).expect(403);

    expect(ctx.channels.rows.map(({ name }) => name)).toEqual(['deploys']);
  });

  it('logs no channel name and no token', async () => {
    const id = await ctx.createChannel(ALICE, NAME);
    const { token } = await ctx.issueToken(ALICE, id);

    await ctx.send('get', '/channels.json', ALICE).expect(200);
    await ctx.send('patch', channelPath(id), ALICE, { name: `${NAME}-renamed` }).expect(200);
    await ctx.send('post', '/channels.json', ALICE, { name: `${NAME}\u0000` }).expect(400);
    await ctx.send('post', '/channels.json', ALICE, { name: NAME }).set(CROSS_SITE).expect(403);
    await ctx.bearer('get', channelPath(id), token).expect(200);
    await ctx.bearer('get', channelPath(999999), token).expect(404);

    expect(logged()).toContain(`/channels/${id}.json`);
    expect(logged()).not.toContain(NAME);
    expect(logged()).not.toContain(token);
  });
});
