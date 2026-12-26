import recordCreatedToken from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/createdToken.js';
import { installFakeWindow, uninstallFakeWindow } from '../../../../../../../support/fakeWindow.js';

describe('recordCreatedToken', () => {
  afterEach(() => {
    uninstallFakeWindow();
  });

  it('appends the row without the secret, which goes only to the panel', () => {
    const storage = () => jasmine.createSpyObj('storage', ['setItem']);
    const fake = installFakeWindow({
      localStorage: storage(), sessionStorage: storage(), location: { hash: '#/api-tokens' },
    });
    let tokens = [{ id: 1 }];
    let secret = null;

    recordCreatedToken({
      id: 2, token: 'raw', label: 'agent', resourceType: 'chat', resourceId: 3, createdAt: 'now',
    }, {
      setTokens: (update) => { tokens = update(tokens); },
      setSecret: (value) => { secret = value; },
    });

    expect(tokens).toEqual([{ id: 1 }, {
      id: 2, label: 'agent', resourceType: 'chat', resourceId: 3, createdAt: 'now', lastUsedAt: null,
    }]);
    expect(secret).toEqual({ id: 2, token: 'raw' });
    expect(fake.localStorage.setItem).not.toHaveBeenCalled();
    expect(fake.sessionStorage.setItem).not.toHaveBeenCalled();
    expect(fake.location.hash).toBe('#/api-tokens');
  });
});
