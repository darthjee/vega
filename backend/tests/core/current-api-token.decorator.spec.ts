import { ExecutionContext } from '@nestjs/common';
import { getCurrentApiToken } from '../../src/core/current-api-token.decorator.js';

describe('getCurrentApiToken', () => {
  const contextFor = (request: object): ExecutionContext =>
    ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

  it('returns the token scope of a token-authenticated request', () => {
    const apiToken = { id: 1, resourceType: 'channel', resourceId: 2 };

    expect(getCurrentApiToken(undefined, contextFor({ apiToken }))).toBe(apiToken);
  });

  it('returns undefined on a cookie request', () => {
    expect(getCurrentApiToken(undefined, contextFor({ user: { sub: 1 } }))).toBeUndefined();
  });
});
