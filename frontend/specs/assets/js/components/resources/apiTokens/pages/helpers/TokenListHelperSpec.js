import TokenListHelper from '../../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/TokenListHelper.jsx';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

const CREATED = '2026-01-02T03:04:05.000Z';
const USED = '2026-02-03T04:05:06.000Z';
const TOKENS = [
  { id: 71, label: 'first', resourceType: 'chat', resourceId: 3, createdAt: CREATED, lastUsedAt: null },
  { id: 72, label: '<b>second</b>', resourceType: 'chat', resourceId: 4, createdAt: CREATED, lastUsedAt: USED },
];

const render = (state) => renderedOutput(TokenListHelper.render({
  tokens: TOKENS,
  loadError: null,
  canManage: true,
  pendingIds: new Set(),
  registry: [],
  names: new Map(),
  ...state,
}, { onRevoke: () => undefined }));

describe('TokenListHelper', () => {
  it('renders the loading state', () => {
    expect(render({ tokens: null }).contains('Loading')).toBeTrue();
  });

  it('renders the load error', () => {
    expect(render({ tokens: null, loadError: 'boom' }).containsElement('div', 'boom')).toBeTrue();
  });

  it('renders the empty state', () => {
    expect(render({ tokens: [] }).contains('No tokens yet.')).toBeTrue();
  });

  it('renders label, scope, dates and Never', () => {
    const page = render({});

    expect(page.containsInOrder(
      'first', 'chat #3', new Date(CREATED).toLocaleString(), 'Never',
      'chat #4', new Date(USED).toLocaleString(),
    )).toBeTrue();
    expect(page.contains('>71<')).toBeFalse();
  });

  it('renders labels as text only', () => {
    expect(render({}).containsTag('b>')).toBeFalse();
  });

  it('offers revocation to a manager', () => {
    expect(render({}).containsElement('button', 'Revoke')).toBeTrue();
  });

  it('offers no revocation otherwise', () => {
    expect(render({ canManage: false }).containsTag('button')).toBeFalse();
  });

  it('disables the button of a pending revocation', () => {
    expect(render({ pendingIds: new Set([71]) }).contains('disabled=""')).toBeTrue();
    expect(render({}).contains('disabled=""')).toBeFalse();
  });
});
