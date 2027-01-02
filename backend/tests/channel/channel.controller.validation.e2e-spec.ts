import { ALICE, channelPath, useChannelTestApp } from './support/use-channel-test-app.js';

const INVALID_BODIES: Array<[string, object]> = [
  ['a missing name', {}],
  ['a number as name', { name: 7 }],
  ['a null name', { name: null }],
  ['an array as name', { name: ['a'] }],
  ['a blank name', { name: '   ' }],
  ['a name over 100 characters', { name: 'a'.repeat(101) }],
  ['a control character', { name: 'a\u0000b' }],
  ['a line feed', { name: 'a\nb' }],
  ['an unpaired surrogate', { name: 'a\ud800' }],
  ['an unknown field', { name: 'ok', topic: 'x' }],
  ['an id', { name: 'ok', id: 99 }],
  ['a user_id', { name: 'ok', user_id: 99 }],
  ['a userId', { name: 'ok', userId: 99 }],
  ['an organizationId', { name: 'ok', organizationId: 1 }],
  ['a lastSequence', { name: 'ok', lastSequence: 5 }],
];

describe('ChannelController validation (e2e)', () => {
  const ctx = useChannelTestApp();

  it.each(INVALID_BODIES)('answers 400 on create for %s', async (_label, body) => {
    const response = await ctx.send('post', '/channels.json', ALICE, body).expect(400);

    expect(response.headers['x-cache-invalidate']).toBeUndefined();
    expect(ctx.channels.rows).toEqual([]);
  });

  it.each(INVALID_BODIES)('answers 400 on rename for %s', async (_label, body) => {
    const id = await ctx.createChannel(ALICE);

    await ctx.send('patch', channelPath(id), ALICE, body).expect(400);

    expect(ctx.channels.rows[0].name).toBe('deploys');
  });

  it.each([999999, 'abc'])('answers 400 before looking up the channel %s', async (id) => {
    const findOne = jest.spyOn(ctx.channels, 'findOne');

    await ctx.send('patch', channelPath(id), ALICE, { name: '' }).expect(400);

    expect(findOne).not.toHaveBeenCalled();
    findOne.mockRestore();
  });

  it('accepts a name of 100 multi-byte characters', async () => {
    await ctx.send('post', '/channels.json', ALICE, { name: '\u{1F600}'.repeat(100) }).expect(201);
  });
});
