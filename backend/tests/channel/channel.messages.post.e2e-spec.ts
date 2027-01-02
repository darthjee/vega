import { ALICE, messagesPath, useChannelTestApp } from './support/use-channel-test-app.js';

const VALID = { author: 'agent', content: 'hello' };

describe('Channel message posting (e2e)', () => {
  const ctx = useChannelTestApp();
  let id: number;
  let token: string;

  beforeEach(async () => {
    id = await ctx.createChannel(ALICE);
    ({ token } = await ctx.issueToken(ALICE, id));
  });

  it('answers 201 with exactly the public fields', async () => {
    const response = await ctx.post(id, token).expect(201);

    expect(response.body).toEqual({ sequence: 1, ...VALID, createdAt: expect.any(String) });
  });

  it('trims the author and stores the content as sent', async () => {
    const content = '  first\n\tsecond 😀  ';

    const response = await ctx.post(id, token, { author: '  agent  ', content }).expect(201);

    expect(response.body).toMatchObject({ author: 'agent', content });
  });

  it('stores two messages for the same body, with consecutive sequences per channel', async () => {
    const other = await ctx.createChannel(ALICE, 'other');
    const second = await ctx.issueToken(ALICE, other);

    expect((await ctx.post(id, token).expect(201)).body.sequence).toBe(1);
    expect((await ctx.post(id, token).expect(201)).body.sequence).toBe(2);
    expect((await ctx.post(other, second.token).expect(201)).body.sequence).toBe(1);
    expect((await ctx.send('get', `/channels/${id}.json`, ALICE).expect(200)).body.lastSequence).toBe(2);
  });

  it('accepts the fields at their bounds, counted in code points', async () => {
    await ctx.post(id, token, { author: '😀'.repeat(64), content: '😀'.repeat(4000) }).expect(201);
  });

  it.each(['constructor', '__proto__', 'toString'])('answers 400 to a %s field, storing nothing', async (field) => {
    const response = await ctx.bearer('post', messagesPath(id), token)
      .set('Content-Type', 'application/json')
      .send(`{"author":"a","content":"x","${field}":1}`)
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(ctx.messages.rows).toEqual([]);
  });

  it.each([
    ['a missing author', { content: 'x' }],
    ['a blank author', { author: '   ', content: 'x' }],
    ['a long author', { author: '😀'.repeat(65), content: 'x' }],
    ['a control character in the author', { author: 'a\nb', content: 'x' }],
    ['an unpaired surrogate in the author', { author: 'a\ud800', content: 'x' }],
    ['a non-string author', { author: 1, content: 'x' }],
    ['a missing content', { author: 'a' }],
    ['an empty content', { author: 'a', content: '' }],
    ['a blank content', { author: 'a', content: ' \n\t ' }],
    ['a long content', { author: 'a', content: 'x'.repeat(4001) }],
    ['a carriage return in the content', { author: 'a', content: 'a\r\nb' }],
    ['a null character in the content', { author: 'a', content: 'a\u0000' }],
    ['an unpaired surrogate in the content', { author: 'a', content: '\udc00' }],
    ['a non-string content', { author: 'a', content: ['x'] }],
    ['a sequence', { ...VALID, sequence: 9 }],
    ['a channel id', { ...VALID, channelId: 9 }],
    ['an owner field', { ...VALID, user_id: 9 }],
    ['an array body', []],
    ['an array of messages', [VALID]],
    ['no body', undefined],
  ])('answers 400 to %s, storing nothing', async (_label, body) => {
    const response = await ctx.bearer('post', messagesPath(id), token, body).expect(400);

    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(ctx.messages.rows).toEqual([]);
    expect(ctx.channels.rows[0].lastSequence).toBe(0);
  });
});
