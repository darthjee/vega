import React from 'react';
import ApiTokens from '../../../../../../../assets/js/components/resources/apiTokens/pages/ApiTokens.jsx';
import ApiTokensHelper from '../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/ApiTokensHelper.jsx';
import ApiTokensClient from '../../../../../../../assets/js/client/ApiTokensClient.js';
import resourceTypes from '../../../../../../../assets/js/utils/apiTokens/resourceTypes.js';
import {
  DEFAULT_OWNER_CONTEXT,
  OwnerContext,
} from '../../../../../../../assets/js/components/common/ownerContext/hooks/useOwnerContext.js';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';
import { installFakeWindow, uninstallFakeWindow } from '../../../../../../support/fakeWindow.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];

const inContext = (value, props = {}) => React.createElement(
  OwnerContext.Provider,
  { value: { ...DEFAULT_OWNER_CONTEXT, role: 'owner', ...value } },
  React.createElement(ApiTokens, props),
);

function capture(value, props) {
  const captured = [];

  spyOn(ApiTokensHelper, 'render').and.callFake((state, handlers) => {
    captured.push({ state, handlers });
    return React.createElement('div');
  });
  renderedOutput(inContext(value, props));

  return captured;
}

describe('ApiTokens', () => {
  afterEach(() => {
    uninstallFakeWindow();
  });

  CONTEXTS.forEach((context) => {
    describe(`in the ${context.kind} context`, () => {
      it('starts loading, with no secret, and the real registry', () => {
        const [{ state }] = capture({ context });

        expect(state).toEqual(jasmine.objectContaining({
          context, tokens: null, secret: null, status: null, registry: resourceTypes, canManage: true,
        }));
      });

      it('has no secret after a remount', () => {
        const captured = capture({ context });

        captured[0].handlers.onCreated({ id: 1, token: 'raw' });
        renderedOutput(inContext({ context }));

        expect(captured[1].state.secret).toBeNull();
      });

      it('revokes through the context', async () => {
        installFakeWindow({ confirm: () => true });
        spyOn(ApiTokensClient, 'revoke').and.resolveTo({});
        const [{ handlers }] = capture({ context });

        await handlers.onRevoke({ id: 4, label: 'agent' });

        expect(ApiTokensClient.revoke).toHaveBeenCalledWith(context, 4);
      });

      it('wires the outcome handlers', () => {
        const [{ handlers }] = capture({ context });

        ['onDismiss', 'onNotFound', 'onForbidden']
          .forEach((name) => expect(() => handlers[name]()).not.toThrow());
      });
    });
  });

  it('accepts an injected registry', () => {
    const registry = [{ type: 'chat' }];

    expect(capture({}, { registry })[0].state.registry).toBe(registry);
  });

  [['user', false], ['admin', true], ['owner', true], [null, false]].forEach(([role, expected]) => {
    it(`${expected ? 'lets' : 'does not let'} a ${role} manage tokens`, () => {
      expect(capture({ context: CONTEXTS[1], role })[0].state.canManage).toBe(expected);
    });
  });
});
