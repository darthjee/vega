import type request from 'supertest';
import {
  ALICE,
  ALICE_ORG,
  BOB,
  channelPath,
  member,
  messagesPath,
  ORG_OWNER,
  useChannelTestApp,
  VADER,
  withoutTimestamp,
} from './support/use-channel-test-app.js';

const INVALID_TOKEN = 'Invalid or expired access token';
const BODY = { author: 'agent', content: 'hello' };

describe('Channel messages access (e2e)', () => {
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

  const expectUniform404 = (response: request.Response): void => {
    expect(response.status).toBe(404);
    expect(withoutTimestamp(response)).toEqual(uniform);
  };

  const expectRefused = async (id: number | string, token: string): Promise<void> => {
    expectUniform404(await ctx.bearer('get', messagesPath(id), token));
    expectUniform404(await ctx.post(id, token));
    expect(ctx.messages.rows).toEqual([]);
  };

  it('answers 401 to an anonymous read or post', async () => {
    await ctx.anonymous('get', messagesPath(own)).expect(401);
    await ctx.anonymous('post', messagesPath(own), BODY).expect(401);
    expect(ctx.messages.rows).toEqual([]);
  });

  it('lets a token of the channel post and read', async () => {
    const { token } = await ctx.issueToken(ALICE, own);

    await ctx.post(own, token).expect(201);
    const page = await ctx.bearer('get', messagesPath(own), token).expect(200);

    expect(page.body.messages).toHaveLength(1);
  });

  it('lets the owner\'s session read but not post', async () => {
    await ctx.send('get', messagesPath(own), ALICE).expect(200);

    expectUniform404(await ctx.send('post', messagesPath(own), ALICE, BODY));
    expect(ctx.messages.rows).toEqual([]);
  });

  it('answers 400 to an invalid body of the owner\'s session, before the channel lookup', async () => {
    await ctx.send('post', messagesPath(own), ALICE, { author: 'a' }).expect(400);
    await ctx.send('post', messagesPath(999999), ALICE, { author: 'a' }).expect(400);
  });

  it.each([
    ['another channel of the same user', () => sibling],
    ['another user\'s channel', () => foreign],
    ['an unknown channel', () => 999999],
    ['a malformed id', () => 'abc'],
    ['a zero-padded id', () => '007'],
  ])('answers the uniform 404 to a token addressing %s', async (_label, id) => {
    const { token } = await ctx.issueToken(ALICE, own);

    await expectRefused(id(), token);
  });

  it.each([
    ['an unknown channel', () => 999999],
    ['another user\'s channel', () => foreign],
    ['a malformed id', () => 'abc'],
  ])('answers the uniform 404 to the owner\'s session for %s', async (_label, id) => {
    expectUniform404(await ctx.send('get', messagesPath(id()), ALICE));
    expectUniform404(await ctx.send('post', messagesPath(id()), ALICE, BODY));
  });

  it('gives a global admin no access to another user\'s messages', async () => {
    expectUniform404(await ctx.send('get', messagesPath(own), VADER));
    expectUniform404(await ctx.send('post', messagesPath(own), VADER, BODY));
  });

  it('gives a token created for another user\'s channel id nothing', async () => {
    const { token } = await ctx.issueToken(BOB, own);

    await expectRefused(own, token);
  });

  it('gives an organization token no personal channel', async () => {
    const { token } = await ctx.issueToken(ORG_OWNER, own, { orgId: ALICE_ORG });

    await expectRefused(own, token);
  });

  it('answers the uniform 404 to a token of another resource type', async () => {
    const { token } = await ctx.issueToken(ALICE, own, { resourceType: 'gadget' });

    await expectRefused(own, token);
  });

  it('stops a revoked token, keeping its messages for the owner', async () => {
    const { id, token } = await ctx.issueToken(ALICE, own);
    await ctx.post(own, token).expect(201);
    await ctx.send('delete', member(null, id), ALICE).expect(204);

    for (const response of [await ctx.bearer('get', messagesPath(own), token), await ctx.post(own, token)]) {
      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe(INVALID_TOKEN);
    }
    const page = await ctx.send('get', messagesPath(own), ALICE).expect(200);

    expect(page.body.messages).toHaveLength(1);
  });

  it('never falls back to the session cookie on a Bearer request', async () => {
    const { token } = await ctx.issueToken(ALICE, sibling);

    await ctx.send('get', messagesPath(own), ALICE).set('Authorization', 'Bearer unknown').expect(401);
    await ctx.send('post', messagesPath(own), ALICE, BODY).set('Authorization', 'Bearer unknown').expect(401);
    expectUniform404(await ctx.send('get', messagesPath(own), ALICE).set('Authorization', `Bearer ${token}`));
  });

  it('mounts no message route under an organization', async () => {
    const path = `/orgs/${ALICE_ORG}${messagesPath(own)}`;

    await ctx.send('get', path, ALICE).expect(404);
    await ctx.send('post', path, ALICE, BODY).expect(404);
  });
});
