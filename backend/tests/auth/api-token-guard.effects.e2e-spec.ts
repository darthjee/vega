import { gadget, slowHandler, useApiTokenGuardTestApp } from './api-token-guard.e2e-test-support.js';
import { ALICE, ALICE_ORG, member, ORG_ADMIN } from './api-token.controller.e2e-test-support.js';

const PAST = new Date('2020-01-01T00:00:00Z');

describe('ApiTokenGuard effects (e2e)', () => {
  const ctx = useApiTokenGuardTestApp();

  const row = (id: number) => ctx.tokens.rows.find((token) => token.id === id)!;

  describe('cache headers', () => {
    it.each([
      ['personal', null, ALICE],
      ['organization', ALICE_ORG, ORG_ADMIN],
    ])('never lets a %s token read or write be cached', async (_label, orgId, username) => {
      const { token } = await ctx.issue(orgId, username);

      const read = await ctx.bearer('get', gadget(orgId), token).expect(200);
      const write = await ctx.bearer('post', gadget(orgId), token).expect(201);

      for (const { headers } of [read, write]) {
        expect(headers['x-skip-cache']).toBe('true');
        expect(headers['x-cache-allow']).toBeUndefined();
        expect(headers['cache-control']).toBe('no-store');
      }
    });

    it('keeps the headers of cookie reads and the invalidation of token writes', async () => {
      const { token } = await ctx.issue(null, ALICE);

      const read = await ctx.send('get', gadget(null), ALICE).expect(200);
      const cookieWrite = await ctx.send('post', gadget(null), ALICE).expect(201);
      const tokenWrite = await ctx.bearer('post', gadget(null), token).expect(201);

      expect(read.headers['x-cache-allow']).toBe('true');
      expect(read.headers['x-skip-cache']).toBeUndefined();
      expect(read.headers['cache-control']).toBe('private, no-store');
      expect(cookieWrite.headers['x-cache-invalidate']).toBeDefined();
      expect(tokenWrite.headers['x-cache-invalidate']).toBe(cookieWrite.headers['x-cache-invalidate']);
    });
  });

  describe('last_used_at', () => {
    it('advances on each successful authentication', async () => {
      const { id, token } = await ctx.issue(null, ALICE);
      row(id).lastUsedAt = PAST;

      await ctx.bearer('get', gadget(null), token).expect(200);

      expect(row(id).lastUsedAt!.getTime()).toBeGreaterThan(PAST.getTime());
    });

    it.each([
      ['another owner path', gadget(ALICE_ORG), 404],
      ['a route that did not opt in', gadget(null, 'closed'), 401],
    ])('does not advance on %s', async (_case, path, status) => {
      const { id, token } = await ctx.issue(null, ALICE);
      row(id).lastUsedAt = PAST;

      await ctx.bearer('get', path, token).expect(status);

      expect(row(id).lastUsedAt).toBe(PAST);
    });

    it('does not advance on a revoked token', async () => {
      const { id, token } = await ctx.issue(null, ALICE);
      Object.assign(row(id), { lastUsedAt: PAST, revokedAt: new Date() });

      await ctx.bearer('get', gadget(null), token).expect(401);

      expect(row(id).lastUsedAt).toBe(PAST);
    });
  });

  it('lets a request in flight complete when its token is revoked, then rejects the next one', async () => {
    const { id, token } = await ctx.issue(null, ALICE);
    let release: () => void = () => undefined;
    slowHandler.release = new Promise((resolve) => {
      release = resolve;
    });
    const entered = new Promise<void>((resolve) => {
      slowHandler.enter = resolve;
    });

    const inFlight = ctx.bearer('get', gadget(null, 'slow'), token).then((response) => response);
    await entered;
    await ctx.send('delete', member(null, id), ALICE).expect(204);
    release();

    expect((await inFlight).status).toBe(200);
    await ctx.bearer('get', gadget(null, 'slow'), token).expect(401);
  });
});
