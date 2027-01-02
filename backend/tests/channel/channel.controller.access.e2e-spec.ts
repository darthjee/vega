import {
  ALICE,
  ALICE_ORG,
  BOB,
  channelPath,
  member,
  ORG_OWNER,
  useChannelTestApp,
  VADER,
  withoutTimestamp,
} from './support/use-channel-test-app.js';

type Method = 'get' | 'post' | 'patch';

const ROUTES: Array<[Method, (id: number) => string, object | undefined]> = [
  ['get', () => '/channels.json', undefined],
  ['post', () => '/channels.json', { name: 'new' }],
  ['get', channelPath, undefined],
  ['patch', channelPath, { name: 'new' }],
];
const TOKENLESS = ROUTES.filter(([method, path]) => !(method === 'get' && path === channelPath));
const INVALID_TOKEN = 'Invalid or expired access token';

describe('ChannelController access (e2e)', () => {
  const ctx = useChannelTestApp();
  let own: number;
  let sibling: number;
  let foreign: number;
  let uniform: object;

  beforeEach(async () => {
    own = await ctx.createChannel(ALICE, 'own');
    sibling = await ctx.createChannel(ALICE, 'sibling');
    foreign = await ctx.createChannel(BOB, 'foreign');
    uniform = withoutTimestamp(await ctx.send('get', channelPath(999999), ALICE).expect(404));
  });

  const expectUniform404 = (response: Parameters<typeof withoutTimestamp>[0]): void => {
    expect(response.status).toBe(404);
    expect(withoutTimestamp(response)).toEqual(uniform);
    expect(response.headers['x-cache-invalidate']).toBeUndefined();
  };

  it.each(ROUTES)('answers 401 to an anonymous %s', async (method, path, body) => {
    await ctx.anonymous(method, path(own), body).expect(401);
  });

  it('lets a token show its own channel', async () => {
    const { token } = await ctx.issueToken(ALICE, own);

    const response = await ctx.bearer('get', channelPath(own), token).expect(200);

    expect(Object.keys(response.body).sort()).toEqual(['createdAt', 'id', 'lastSequence', 'name']);
  });

  it.each(TOKENLESS)('answers 401 to a token-only %s (the header is ignored)', async (method, path, body) => {
    const { token } = await ctx.issueToken(ALICE, own);

    await ctx.bearer(method, path(own), token, body).expect(401);

    expect(ctx.channels.rows.map(({ name }) => name)).toEqual(['own', 'sibling', 'foreign']);
  });

  it('ignores a Bearer header next to a session on a route closed to tokens', async () => {
    const response = await ctx.send('get', '/channels.json', ALICE).set('Authorization', 'Bearer nope').expect(200);

    expect(response.body).toHaveLength(2);
  });

  it.each([
    ['an unknown id', () => 999999],
    ['another user\'s channel', () => foreign],
    ['a non-numeric id', () => 'abc'],
    ['a zero id', () => '0'],
    ['a zero-padded id', () => '007'],
    ['a negative id', () => '-1'],
    ['a decimal id', () => '1.5'],
    ['an out of range id', () => '2147483648'],
  ])('answers the uniform 404 to the owner\'s session for %s', async (_label, id) => {
    expectUniform404(await ctx.send('get', channelPath(id()), ALICE));
    expectUniform404(await ctx.send('patch', channelPath(id()), ALICE, { name: 'hijack' }));
    expect(ctx.channels.rows.map(({ name }) => name)).toEqual(['own', 'sibling', 'foreign']);
  });

  it('gives a global admin no access to another user\'s channel', async () => {
    await ctx.send('get', '/channels.json', VADER).expect(200, []);
    expectUniform404(await ctx.send('get', channelPath(own), VADER));
    expectUniform404(await ctx.send('patch', channelPath(own), VADER, { name: 'hijack' }));
  });

  it.each([
    ['another channel of the same user', () => sibling],
    ['another user\'s channel', () => foreign],
    ['an unknown channel', () => 999999],
    ['a malformed id', () => 'abc'],
  ])('answers the uniform 404 to a token addressing %s', async (_label, id) => {
    const { token } = await ctx.issueToken(ALICE, own);

    expectUniform404(await ctx.bearer('get', channelPath(id()), token));
  });

  it('gives a token created for another user\'s channel id nothing', async () => {
    const { token } = await ctx.issueToken(BOB, own);

    expectUniform404(await ctx.bearer('get', channelPath(own), token));
  });

  it('gives an organization token no personal channel', async () => {
    const { token } = await ctx.issueToken(ORG_OWNER, own, { orgId: ALICE_ORG });

    expectUniform404(await ctx.bearer('get', channelPath(own), token));
  });

  it('answers the uniform 404 to a token of another resource type', async () => {
    const { token } = await ctx.issueToken(ALICE, own, { resourceType: 'gadget' });

    expectUniform404(await ctx.bearer('get', channelPath(own), token));
  });

  it('refuses an unknown or revoked token', async () => {
    const { id, token } = await ctx.issueToken(ALICE, own);
    await ctx.bearer('get', channelPath(own), token).expect(200);
    await ctx.send('delete', member(null, id), ALICE).expect(204);

    for (const secret of [token, 'unknown']) {
      const response = await ctx.bearer('get', channelPath(own), secret).expect(401);

      expect(response.body.error.message).toBe(INVALID_TOKEN);
    }
  });

  it('never falls back to the session cookie on a Bearer show request', async () => {
    const { token } = await ctx.issueToken(ALICE, sibling);

    await ctx.send('get', channelPath(own), ALICE).set('Authorization', 'Bearer unknown').expect(401);
    expectUniform404(await ctx.send('get', channelPath(own), ALICE).set('Authorization', `Bearer ${token}`));
  });
});
