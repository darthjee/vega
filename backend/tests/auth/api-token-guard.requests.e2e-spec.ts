import request from 'supertest';
import { gadget, useApiTokenGuardTestApp } from './api-token-guard.e2e-test-support.js';
import { ALICE, ALICE_ORG, BOB_ORG, NEW_TOKEN, ORG_ADMIN } from './api-token.controller.e2e-test-support.js';
import { loginCookie } from './support/auth-requests.js';
import { UserStatus } from '../../src/auth/entities/user.entity.js';

const INVALID = 'Invalid or expired access token';

describe('ApiTokenGuard request handling (e2e)', () => {
  const ctx = useApiTokenGuardTestApp();
  let cookie: string;

  beforeAll(async () => {
    cookie = await loginCookie(ctx.app);
  });

  const anonymous = (path: string): request.Test => request(ctx.app.getHttpServer()).get(path);
  const userRow = (username: string) => ctx.auth.userRepo.rows.find((user) => user.username === username)!;

  describe.each([
    ['personal', null, ALICE],
    ['organization', ALICE_ORG, ORG_ADMIN],
  ])('on the %s path', (_label, orgId, username) => {
    it('authenticates the token as its creator and attaches owner and scope', async () => {
      const { id, token } = await ctx.issue(orgId, username);

      const { body } = await ctx.bearer('get', gadget(orgId), token).expect(200);

      expect(body.user).toEqual({ sub: ctx.userId(username), username, isAdmin: false });
      expect(body.owner).toEqual(
        orgId === null
          ? { kind: 'user', userId: ctx.userId(username) }
          : { kind: 'organization', organizationId: orgId, role: 'admin' },
      );
      expect(body.apiToken).toEqual({ id, resourceType: NEW_TOKEN.resourceType, resourceId: NEW_TOKEN.resourceId });
    });

    it('accepts the scheme in any case', async () => {
      const { token } = await ctx.issue(orgId, username);

      await anonymous(gadget(orgId)).set('Authorization', `bEaReR ${token}`).expect(200);
    });

    it.each([undefined, 'Basic ZGFydGhqZWU6cGFzcw=='])(
      'takes the cookie path when Authorization is %j',
      async (header) => {
        const headers: Record<string, string> = header ? { Authorization: header } : {};
        const rejected = await anonymous(gadget(orgId)).set(headers).expect(401);
        const test = ctx.send('get', gadget(orgId), username).set(headers);
        const { body } = await test.expect(200);

        expect(rejected.body.error).toMatchObject({ message: 'Missing access token' });
        expect(body.apiToken).toBeNull();
      },
    );

    it.each(['Bearer', 'Bearer not-a-token', 'Bearer two words', 'bearer vga_unknown'])(
      'answers 401 to %j with no cookie fallback',
      async (header) => {
        const response = await ctx.send('get', gadget(orgId), username).set('Authorization', header).expect(401);

        expect(response.body.error.message).toBe(INVALID);
      },
    );

    it('answers 401 for a revoked token', async () => {
      const { id, token } = await ctx.issue(orgId, username);
      ctx.tokens.rows.find((row) => row.id === id)!.revokedAt = new Date();

      const response = await ctx.bearer('get', gadget(orgId), token).expect(401);

      expect(response.body.error.message).toBe(INVALID);
    });

    it('answers 401 when the creator no longer exists', async () => {
      const { id, token } = await ctx.issue(orgId, username);
      ctx.tokens.rows.find((row) => row.id === id)!.createdByUserId = 9999;

      await ctx.bearer('get', gadget(orgId), token).expect(401);
    });

    it.each([UserStatus.PENDING, UserStatus.DENIED])('answers 401 for a %s creator', async (status) => {
      const { token } = await ctx.issue(orgId, username);
      userRow(username).status = status;

      try {
        await ctx.bearer('get', gadget(orgId), token).expect(401);
      } finally {
        userRow(username).status = UserStatus.APPROVED;
      }
    });

    it('answers 404 for a token of another resource type', async () => {
      const { token } = await ctx.issue(orgId, username, { resourceType: 'board' });

      await ctx.bearer('get', gadget(orgId), token).expect(404);
    });

    it('answers 403 to a cross-site write before looking at the token', async () => {
      const { token } = await ctx.issue(orgId, username);

      await ctx.bearer('post', gadget(orgId), token).set('Sec-Fetch-Site', 'cross-site').expect(403);
    });
  });

  it.each([
    ['a personal token on an organization path', null, ALICE, ALICE_ORG],
    ['an organization token on a personal path', ALICE_ORG, ORG_ADMIN, null],
    ['an organization token on another organization', ALICE_ORG, ORG_ADMIN, BOB_ORG],
    ['a malformed organization id', ALICE_ORG, ORG_ADMIN, '01'],
    ['a personal token on a malformed organization id', null, ALICE, 'abc'],
  ])('answers the uniform 404 for %s', async (_case, ownerOrg, username, pathOrg) => {
    const { token } = await ctx.issue(ownerOrg, username);
    const unknown = await ctx.send('get', gadget(9999), ALICE).expect(404);

    const response = await ctx.bearer('get', gadget(pathOrg), token).expect(404);

    expect({ ...response.body, timestamp: null }).toEqual({ ...unknown.body, timestamp: null });
  });

  describe('on a route that did not opt in', () => {
    it('treats a valid Bearer header as absent', async () => {
      const { token } = await ctx.issue(null, ALICE);
      const without = await anonymous(gadget(null, 'closed')).expect(401);

      const response = await ctx.bearer('get', gadget(null, 'closed'), token).expect(401);

      expect({ ...response.body, timestamp: null }).toEqual({ ...without.body, timestamp: null });
    });

    it('authenticates the cookie, ignoring an invalid Bearer header', async () => {
      const response = await anonymous(gadget(null, 'closed'))
        .set('Cookie', [cookie])
        .set('Authorization', 'Bearer vga_unknown')
        .expect(200);

      expect(response.body).toMatchObject({ user: { username: ALICE }, apiToken: null });
    });

    it('keeps token management cookie-only', async () => {
      const { token } = await ctx.issue(null, ALICE);

      await ctx.bearer('get', '/api-tokens.json', token).expect(401);
    });
  });
});
