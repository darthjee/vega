import request from 'supertest';
import {
  ALICE,
  ALICE_ORG,
  collection,
  member,
  NEW_TOKEN,
  useApiTokenTestApp,
} from './api-token.controller.e2e-test-support.js';
import { hashToken } from '../../src/core/token-hash.js';

const CONTEXTS: Array<[string, number | null, string]> = [
  ['personal', null, '/api-tokens'],
  ['organization', ALICE_ORG, `/orgs/${ALICE_ORG}/api-tokens`],
];

describe('ApiTokenController (e2e)', () => {
  const ctx = useApiTokenTestApp();

  const create = async (orgId: number | null, body: object = NEW_TOKEN) =>
    (await ctx.send('post', collection(orgId), ALICE, body).expect(201)).body;

  const list = async (orgId: number | null) => (await ctx.send('get', collection(orgId), ALICE).expect(200)).body;

  describe.each(CONTEXTS)('in the %s context', (_label, orgId, invalidated) => {
    it('returns the raw secret once, storing only its hash and owner', async () => {
      const body = await create(orgId);

      expect(Object.keys(body).sort()).toEqual(['createdAt', 'id', 'label', 'resourceId', 'resourceType', 'token']);
      expect(body).toMatchObject(NEW_TOKEN);
      expect(body.token).toMatch(/^vga_[0-9a-f]{96}$/);
      expect(ctx.tokens.rows).toHaveLength(1);
      expect(ctx.tokens.rows[0]).toMatchObject({
        tokenHash: hashToken(body.token),
        userId: orgId === null ? ctx.userId(ALICE) : null,
        organizationId: orgId,
        createdByUserId: ctx.userId(ALICE),
        revokedAt: null,
      });
      expect(JSON.stringify(ctx.tokens.rows[0])).not.toContain(body.token);
    });

    it('lists the metadata, never the secret or the hash, ordered by id', async () => {
      const first = await create(orgId);
      const second = await create(orgId);
      const body = await list(orgId);

      expect(body.map(({ id }: { id: number }) => id)).toEqual([first.id, second.id]);
      expect(body[0]).toEqual({ ...NEW_TOKEN, id: first.id, createdAt: first.createdAt, lastUsedAt: null });
      expect(JSON.stringify(body)).not.toContain(first.token);
      expect(JSON.stringify(body)).not.toContain(hashToken(first.token));
    });

    it('revokes with 204, keeping the first timestamp on a second revoke, and hides the token', async () => {
      const revoked = await create(orgId);
      const kept = await create(orgId);

      await ctx.send('delete', member(orgId, revoked.id), ALICE).expect(204);
      const revokedAt = ctx.tokens.rows[0].revokedAt;
      await ctx.send('delete', member(orgId, revoked.id), ALICE).expect(204);

      expect(revokedAt).toBeInstanceOf(Date);
      expect(ctx.tokens.rows[0].revokedAt).toBe(revokedAt);
      expect(ctx.tokens.rows[0].tokenHash).toBe(hashToken(revoked.token));
      expect(ctx.tokens.rows[1].revokedAt).toBeNull();
      expect((await list(orgId)).map(({ id }: { id: number }) => id)).toEqual([kept.id]);
    });

    it('marks the list user-scoped and never caches the writes, which invalidate the collection', async () => {
      const read = await ctx.send('get', collection(orgId), ALICE).expect(200);
      expect(read.headers['x-cache-allow']).toBe('true');
      expect(read.headers['x-skip-cache']).toBeUndefined();
      expect(read.headers['cache-control']).toBe('private, no-store');

      const created = await ctx.send('post', collection(orgId), ALICE, NEW_TOKEN).expect(201);
      const revoked = await ctx.send('delete', member(orgId, created.body.id), ALICE).expect(204);

      [created, revoked].forEach((response) => {
        expect(response.headers['x-cache-invalidate']).toBe(invalidated);
        expect(response.headers['x-skip-cache']).toBe('true');
        expect(response.headers['cache-control']).toBe('no-store');
      });
    });

    it('answers 401 to a request carrying only a Bearer token', async () => {
      const { token, id } = await create(orgId);
      const server = ctx.app.getHttpServer();
      const bearer = `Bearer ${token}`;

      await request(server).get(collection(orgId)).set('Authorization', bearer).expect(401);
      await request(server).post(collection(orgId)).set('Authorization', bearer).send(NEW_TOKEN).expect(401);
      await request(server).delete(member(orgId, id)).set('Authorization', bearer).expect(401);
      expect(ctx.tokens.rows).toHaveLength(1);
      expect(ctx.tokens.rows[0].revokedAt).toBeNull();
    });

    it('rejects a cross-site write', async () => {
      await ctx
        .send('post', collection(orgId), ALICE, NEW_TOKEN)
        .set('Sec-Fetch-Site', 'cross-site')
        .set('Origin', 'https://evil.example')
        .expect(403);
      expect(ctx.tokens.rows).toHaveLength(0);
    });
  });
});
