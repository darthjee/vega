import { ALICE, collection, NEW_TOKEN, useApiTokenTestApp } from './api-token.controller.e2e-test-support.js';
import { MAX_ID } from '../../src/core/parse-id.js';

const INVALID: Array<[string, object]> = [
  ['a missing label', { label: undefined }],
  ['a non-string label', { label: 5 }],
  ['a blank label', { label: '   ' }],
  ['a label too long', { label: 'a'.repeat(256) }],
  ['a label with a control character', { label: 'a\nb' }],
  ['a missing resourceType', { resourceType: undefined }],
  ['a non-string resourceType', { resourceType: ['channel'] }],
  ['a blank resourceType', { resourceType: '  ' }],
  ['a resourceType too long', { resourceType: 'a'.repeat(65) }],
  ['a resourceType with a control character', { resourceType: 'a\u0000b' }],
  ['a missing resourceId', { resourceId: undefined }],
  ['a numeric string resourceId', { resourceId: '7' }],
  ['a null resourceId', { resourceId: null }],
  ['a zero resourceId', { resourceId: 0 }],
  ['a negative resourceId', { resourceId: -1 }],
  ['a fractional resourceId', { resourceId: 1.5 }],
  ['a resourceId out of range', { resourceId: MAX_ID + 1 }],
  ['a userId', { userId: 2 }],
  ['an organizationId', { organizationId: 1 }],
  ['a createdByUserId', { createdByUserId: 2 }],
  ['a token', { token: 'vga_chosen' }],
];

describe('ApiTokenController validation (e2e)', () => {
  const ctx = useApiTokenTestApp();

  it.each(INVALID)('answers 400 for %s', async (_label, override) => {
    const response = await ctx.send('post', collection(null), ALICE, { ...NEW_TOKEN, ...override }).expect(400);

    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(ctx.tokens.rows).toHaveLength(0);
  });

  it('trims the strings and accepts the limits, counted in code points', async () => {
    const label = '\u{1F600}'.repeat(255);
    const resourceType = 'a'.repeat(64);
    const response = await ctx
      .send('post', collection(null), ALICE, {
        label: `  ${label}  `,
        resourceType: ` ${resourceType} `,
        resourceId: MAX_ID,
      })
      .expect(201);

    expect(response.body).toMatchObject({ label, resourceType, resourceId: MAX_ID });
  });
});
