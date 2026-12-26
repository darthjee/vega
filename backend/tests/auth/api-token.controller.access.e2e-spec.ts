import {
  ALICE,
  ALICE_ORG,
  BOB,
  BOB_ORG,
  collection,
  member,
  NEW_TOKEN,
  ORG_ADMIN,
  ORG_OWNER,
  ORG_USER,
  useApiTokenTestApp,
  VADER,
} from './api-token.controller.e2e-test-support.js';
import { withoutTimestamp } from './organization.controller.e2e-test-support.js';

const UNIFORM_404 = { error: { code: 'NOT_FOUND', message: 'Not Found' }, statusCode: 404 };
const UNIFORM_403 = { error: { code: 'FORBIDDEN', message: 'Forbidden' }, statusCode: 403 };

describe('ApiTokenController access (e2e)', () => {
  const ctx = useApiTokenTestApp();

  const create = async (user: string, orgId: number | null): Promise<number> =>
    (await ctx.send('post', collection(orgId), user, NEW_TOKEN).expect(201)).body.id;

  const listedIds = async (user: string, orgId: number | null): Promise<number[]> => {
    const response = await ctx.send('get', collection(orgId), user).expect(200);

    return response.body.map(({ id }: { id: number }) => id);
  };

  describe('organization roles', () => {
    it('lets a user list but neither create nor revoke', async () => {
      const id = await create(ALICE, ALICE_ORG);

      expect(await listedIds(ORG_USER, ALICE_ORG)).toEqual([id]);

      const created = await ctx.send('post', collection(ALICE_ORG), ORG_USER, NEW_TOKEN).expect(403);
      const invalid = await ctx.send('post', collection(ALICE_ORG), ORG_USER, { nope: 1 }).expect(403);
      const revoked = await ctx.send('delete', member(ALICE_ORG, id), ORG_USER).expect(403);

      [created, invalid, revoked].forEach((response) => expect(withoutTimestamp(response)).toEqual(UNIFORM_403));
      expect(ctx.tokens.rows).toHaveLength(1);
      expect(ctx.tokens.rows[0].revokedAt).toBeNull();
    });

    it.each([ORG_ADMIN, ORG_OWNER])('lets %s create and revoke, recorded as the creator', async (user) => {
      const id = await create(user, ALICE_ORG);

      expect(ctx.tokens.rows[0]).toMatchObject({
        userId: null,
        organizationId: ALICE_ORG,
        createdByUserId: ctx.userId(user),
      });
      await ctx.send('delete', member(ALICE_ORG, id), user).expect(204);
    });
  });

  describe('isolation', () => {
    it('never lists another owner\'s tokens', async () => {
      const alice = await create(ALICE, null);
      const aliceOrg = await create(ALICE, ALICE_ORG);
      const bob = await create(BOB, null);
      const bobOrg = await create(BOB, BOB_ORG);

      expect(await listedIds(ALICE, null)).toEqual([alice]);
      expect(await listedIds(ALICE, ALICE_ORG)).toEqual([aliceOrg]);
      expect(await listedIds(BOB, null)).toEqual([bob]);
      expect(await listedIds(BOB, BOB_ORG)).toEqual([bobOrg]);
      expect(await listedIds(VADER, null)).toEqual([]);
    });

    it('answers the same uniform 404 for every token the caller does not own', async () => {
      const alice = await create(ALICE, null);
      const aliceOrg = await create(ALICE, ALICE_ORG);
      const bob = await create(BOB, null);
      const bobOrg = await create(BOB, BOB_ORG);
      const attempts: Array<[string, string]> = [
        [ALICE, member(null, 999999)],
        [ALICE, member(null, 'abc')],
        [ALICE, member(null, `0${alice}`)],
        [ALICE, member(null, bob)],
        [ALICE, member(null, aliceOrg)],
        [ALICE, member(ALICE_ORG, alice)],
        [ALICE, member(ALICE_ORG, bobOrg)],
        [ALICE, member(BOB_ORG, bobOrg)],
        [VADER, member(null, alice)],
        [VADER, member(ALICE_ORG, aliceOrg)],
      ];

      for (const [user, path] of attempts) {
        const response = await ctx.send('delete', path, user).expect(404);

        expect(withoutTimestamp(response)).toEqual(UNIFORM_404);
        expect(response.headers['x-cache-invalidate']).toBeUndefined();
      }

      expect(ctx.tokens.rows.map((row) => row.revokedAt)).toEqual([null, null, null, null]);
    });

    it('gives a global admin no access to an organization', async () => {
      const listed = await ctx.send('get', collection(ALICE_ORG), VADER).expect(404);
      const created = await ctx.send('post', collection(ALICE_ORG), VADER, NEW_TOKEN).expect(404);

      [listed, created].forEach((response) => expect(withoutTimestamp(response)).toEqual(UNIFORM_404));
    });
  });
});
