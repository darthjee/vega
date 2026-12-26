import ApiTokensClient from '../../../../assets/js/client/ApiTokensClient.js';
import ApiClient from '../../../../assets/js/client/ApiClient.js';

const CONTEXTS = [
  ['personal', { kind: 'personal' }, ''],
  ['organization', { kind: 'organization', orgId: 5 }, '/orgs/5'],
];

describe('ApiTokensClient', () => {
  CONTEXTS.forEach(([label, context, prefix]) => {
    describe(`in the ${label} context`, () => {
      it('lists the tokens', async () => {
        spyOn(ApiClient, 'getJson').and.resolveTo([{ id: 1 }]);

        const tokens = await ApiTokensClient.list(context);

        expect(ApiClient.getJson).toHaveBeenCalledWith(`${prefix}/api-tokens.json`);
        expect(tokens).toEqual([{ id: 1 }]);
      });

      it('creates a token, sending only the three fields', async () => {
        spyOn(ApiClient, 'postJson').and.resolveTo({ id: 2, token: 'secret' });

        const created = await ApiTokensClient.create(context, {
          label: 'agent', resourceType: 'chat', resourceId: 3, orgId: 9,
        });

        expect(ApiClient.postJson).toHaveBeenCalledWith(
          `${prefix}/api-tokens.json`,
          { label: 'agent', resourceType: 'chat', resourceId: 3 },
        );
        expect(created).toEqual({ id: 2, token: 'secret' });
      });

      it('revokes a token', async () => {
        spyOn(ApiClient, 'deleteJson').and.resolveTo({});

        await ApiTokensClient.revoke(context, 2);

        expect(ApiClient.deleteJson).toHaveBeenCalledWith(`${prefix}/api-tokens/2.json`);
      });
    });
  });
});
