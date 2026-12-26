import scopeText from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/scopeText.js';

const REGISTRY = [{ type: 'chat', displayName: 'Chat' }];
const TOKEN = { resourceType: 'chat', resourceId: 3 };

describe('scopeText', () => {
  it('names a known resource of a registered type', () => {
    const names = new Map([['chat', new Map([[3, 'General']])]]);

    expect(scopeText(TOKEN, REGISTRY, names)).toBe('Chat: General');
  });

  it('falls back to the id of an unknown resource', () => {
    const names = new Map([['chat', new Map()]]);

    expect(scopeText(TOKEN, REGISTRY, names)).toBe('Chat #3');
  });

  it('falls back to the id while the names are missing (loading or failed)', () => {
    expect(scopeText(TOKEN, REGISTRY, new Map())).toBe('Chat #3');
  });

  it('shows type #id for an unregistered type', () => {
    expect(scopeText(TOKEN, [], new Map())).toBe('chat #3');
  });
});
