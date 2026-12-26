import { gadget, useApiTokenGuardTestApp } from './api-token-guard.e2e-test-support.js';
import {
  ALICE_ORG,
  BOB,
  BOB_ORG,
  ORG_ADMIN,
  VADER,
} from './api-token.controller.e2e-test-support.js';
import { OrgRole } from '../../src/core/org-role.js';

describe('ApiTokenGuard roles and admin access (e2e)', () => {
  const ctx = useApiTokenGuardTestApp();

  const membershipOfOrgAdmin = () =>
    ctx.auth.membershipRepo.rows.find((row) => row.userId === ctx.userId(ORG_ADMIN))!;

  describe('with an organization token', () => {
    let membership: ReturnType<typeof membershipOfOrgAdmin>;

    beforeEach(() => {
      membership = membershipOfOrgAdmin();
    });

    afterEach(() => {
      membership.role = OrgRole.ADMIN;

      if (!ctx.auth.membershipRepo.rows.includes(membership)) {
        ctx.auth.membershipRepo.rows.push(membership);
      }
    });

    it('checks the current role, not the one held at creation', async () => {
      const { token } = await ctx.issue(ALICE_ORG, ORG_ADMIN);
      await ctx.bearer('post', gadget(ALICE_ORG, 'manage'), token).expect(201);
      membership.role = OrgRole.USER;

      await ctx.bearer('post', gadget(ALICE_ORG, 'manage'), token).expect(403);
      const { body } = await ctx.bearer('get', gadget(ALICE_ORG), token).expect(200);

      expect(body.owner.role).toBe(OrgRole.USER);
    });

    it('stops working with the uniform 404 once the creator leaves, still recording the use', async () => {
      const { id, token } = await ctx.issue(ALICE_ORG, ORG_ADMIN);
      ctx.auth.membershipRepo.rows.splice(ctx.auth.membershipRepo.rows.indexOf(membership), 1);

      await ctx.bearer('get', gadget(ALICE_ORG), token).expect(404);

      expect(ctx.tokens.rows.find((row) => row.id === id)!.lastUsedAt).toBeInstanceOf(Date);
    });
  });

  describe('with a token created by a global admin', () => {
    it('grants no admin access', async () => {
      const { token } = await ctx.issue(null, VADER);

      const { body } = await ctx.bearer('get', gadget(null), token).expect(200);

      expect(body.user.isAdmin).toBe(false);
      await ctx.bearer('get', '/admin-gadgets/index.json', token).expect(403);
      await ctx.send('get', '/admin-gadgets/index.json', VADER).expect(200);
    });

    it('grants no access to another owner', async () => {
      const { token } = await ctx.issue(null, VADER);

      await ctx.bearer('get', gadget(BOB_ORG), token).expect(404);
      await ctx.bearer('get', gadget(ALICE_ORG), token).expect(404);
    });

    it('does not reach an organization the admin is not a member of', async () => {
      const { id, token } = await ctx.issue(BOB_ORG, BOB);
      ctx.tokens.rows.find((row) => row.id === id)!.createdByUserId = ctx.userId(VADER);

      await ctx.bearer('get', gadget(BOB_ORG), token).expect(404);
    });
  });
});
