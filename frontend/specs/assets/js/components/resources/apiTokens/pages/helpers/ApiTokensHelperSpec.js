import ApiTokensHelper from '../../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/ApiTokensHelper.jsx';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';
import { PERMISSION_DENIED_MESSAGE } from '../../../../../../../../assets/js/components/common/PermissionDenied.jsx';

const noop = () => undefined;
const HANDLERS = {
  onRevoke: noop, onDismiss: noop, onCreated: noop, onNotFound: noop, onForbidden: noop,
};
const ORGS = [{ id: 5, name: 'Acme' }];
const CONTEXTS = [
  [{ kind: 'personal' }, 'Personal'],
  [{ kind: 'organization', orgId: 5 }, 'Acme'],
];
const TOKEN = {
  id: 1, label: 'agent', resourceType: 'chat', resourceId: 3, createdAt: '2026-01-02T03:04:05.000Z', lastUsedAt: null,
};
const REGISTRY = [{ type: 'chat', displayName: 'Chat', loadResources: () => Promise.resolve([]) }];
const EXPLANATION = 'new tokens cannot be created';

const render = (state) => renderedOutput(ApiTokensHelper.render({
  status: null,
  tokens: [TOKEN],
  loadError: null,
  actionError: null,
  secret: null,
  pendingIds: new Set(),
  context: CONTEXTS[0][0],
  orgs: ORGS,
  canManage: true,
  registry: REGISTRY,
  names: new Map(),
  ...state,
}, HANDLERS));

describe('ApiTokensHelper', () => {
  CONTEXTS.forEach(([context, owner]) => {
    describe(`in the ${context.kind} context`, () => {
      it('names the owner and shows the list and the form', () => {
        const page = render({ context });

        expect(page.containsElement('h1', `API tokens: ${owner}`)).toBeTrue();
        expect(page.containsInOrder('New token', 'agent', 'Revoke')).toBeTrue();
      });

      it('replaces the form with an explanation for an empty registry', () => {
        const page = render({ context, registry: [] });

        expect(page.contains(EXPLANATION)).toBeTrue();
        expect(page.containsTag('form')).toBeFalse();
        expect(page.containsInOrder('chat #3', 'Revoke')).toBeTrue();
      });

      it('shows a reader the list without create or revoke controls', () => {
        const page = render({ context, canManage: false });

        expect(page.contains('agent')).toBeTrue();
        expect(page.containsTag('form')).toBeFalse();
        expect(page.containsTag('button')).toBeFalse();
      });

      it('hides the form while the secret is shown', () => {
        const page = render({ context, secret: { id: 1, token: 'raw-secret' } });

        expect(page.containsAttribute('value', 'raw-secret')).toBeTrue();
        expect(page.containsTag('form')).toBeFalse();
      });
    });
  });

  it('falls back to Organization until the name is loaded', () => {
    expect(render({ context: CONTEXTS[1][0], orgs: [] }).contains('API tokens: Organization')).toBeTrue();
  });

  it('hides the form until the list has loaded', () => {
    expect(render({ tokens: null }).containsTag('form')).toBeFalse();
  });

  it('shows the action error', () => {
    expect(render({ actionError: 'offline' }).containsElement('div', 'offline')).toBeTrue();
  });

  it('takes over the view with Not found', () => {
    const page = render({ status: 'not-found' });

    expect(page.containsElement('h1', 'Not found')).toBeTrue();
    expect(page.contains('agent')).toBeFalse();
  });

  it('takes over the view with the permission message', () => {
    const page = render({ status: 'forbidden' });

    expect(page.contains(PERMISSION_DENIED_MESSAGE.replace("'", '&#x27;'))).toBeTrue();
    expect(page.contains('agent')).toBeFalse();
  });
});
