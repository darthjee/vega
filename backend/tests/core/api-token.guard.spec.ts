import { ExecutionContext, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AllowApiToken } from '../../src/core/allow-api-token.decorator.js';
import type { AuthenticatedApiToken } from '../../src/core/api-token-lookup.js';
import { ApiTokenGuard } from '../../src/core/api-token.guard.js';

const PERSONAL: AuthenticatedApiToken = {
  tokenId: 5,
  owner: { kind: 'user', userId: 7 },
  resourceType: 'channel',
  resourceId: 2,
  user: { id: 7, username: 'agent' },
};
const ORGANIZATION: AuthenticatedApiToken = { ...PERSONAL, owner: { kind: 'organization', organizationId: 3 } };
const INVALID = new UnauthorizedException('Invalid or expired access token');
const NOT_FOUND = new NotFoundException();

class Routes {
  @AllowApiToken('channel')
  optedIn(): void {}

  closed(): void {}
}

describe('ApiTokenGuard', () => {
  let lookup: { authenticate: jest.Mock; markUsed: jest.Mock };
  let guard: ApiTokenGuard;

  const run = async (
    authorization: string | undefined,
    params: Record<string, string> = {},
    handler: () => void = Routes.prototype.optedIn,
  ): Promise<Record<string, unknown>> => {
    const request: Record<string, unknown> = { headers: { authorization }, params };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => handler,
      getClass: () => Routes,
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
    return request;
  };

  beforeEach(() => {
    lookup = { authenticate: jest.fn().mockResolvedValue(PERSONAL), markUsed: jest.fn() };
    guard = new ApiTokenGuard(new Reflector(), lookup);
  });

  it('ignores the header on a route that did not opt in', async () => {
    const request = await run('Bearer vga_secret', {}, Routes.prototype.closed);

    expect(request.apiToken).toBeUndefined();
    expect(lookup.authenticate).not.toHaveBeenCalled();
  });

  it.each([undefined, 'Basic dXNlcjpwYXNz', 'BearerToken', ''])(
    'leaves a request with Authorization %j to the cookie path',
    async (header) => {
      const request = await run(header);

      expect(request.user).toBeUndefined();
      expect(lookup.authenticate).not.toHaveBeenCalled();
    },
  );

  it.each(['Bearer vga_secret', 'bearer vga_secret', 'BEARER   vga_secret'])(
    'authenticates %j as the creator, never an admin, and records the use',
    async (header) => {
      const request = await run(header);

      expect(lookup.authenticate).toHaveBeenCalledWith('vga_secret');
      expect(request.user).toStrictEqual({ sub: 7, username: 'agent', isAdmin: false });
      expect(request.apiToken).toEqual({ id: 5, resourceType: 'channel', resourceId: 2 });
      expect(lookup.markUsed).toHaveBeenCalledWith(5);
    },
  );

  it.each([
    ['Bearer', ''],
    ['Bearer one two', 'one two'],
  ])('treats %j as a Bearer request and rejects it with 401', async (header, secret) => {
    lookup.authenticate.mockResolvedValue(null);

    await expect(run(header)).rejects.toThrow(INVALID);
    expect(lookup.authenticate).toHaveBeenCalledWith(secret);
    expect(lookup.markUsed).not.toHaveBeenCalled();
  });

  it('accepts an organization token under its own organization', async () => {
    lookup.authenticate.mockResolvedValue(ORGANIZATION);

    const request = await run('Bearer vga_secret', { orgId: '3' });

    expect(request.apiToken).toBeDefined();
  });

  it.each([
    ['a personal token on an organization path', PERSONAL, { orgId: '3' }],
    ['an organization token on a personal path', ORGANIZATION, {}],
    ['an organization token on another organization', ORGANIZATION, { orgId: '4' }],
    ['a malformed organization id', ORGANIZATION, { orgId: '03' }],
    ['another resource type', { ...PERSONAL, resourceType: 'board' }, {}],
  ])('answers 404 for %s, without recording a use', async (_case, token, params) => {
    lookup.authenticate.mockResolvedValue(token);

    await expect(run('Bearer vga_secret', params as Record<string, string>)).rejects.toThrow(NOT_FOUND);
    expect(lookup.markUsed).not.toHaveBeenCalled();
  });
});
