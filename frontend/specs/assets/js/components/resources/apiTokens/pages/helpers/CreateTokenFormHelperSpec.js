import CreateTokenFormHelper from '../../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/CreateTokenFormHelper.jsx';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

const noop = () => undefined;
const HANDLERS = {
  onLabelChange: noop, onTypeChange: noop, onResourceChange: noop, onSubmit: noop,
};
const LOADED = { status: 'loaded', items: [{ id: 3, name: 'General' }], error: null };
const DISABLED_SUBMIT = '<button type="submit" class="btn btn-primary align-self-start" disabled=""';

const render = (state) => renderedOutput(CreateTokenFormHelper.render({
  label: 'agent',
  resourceType: 'chat',
  resourceId: '3',
  registry: [{ type: 'chat', displayName: 'Chat' }],
  options: LOADED,
  pending: false,
  errors: [],
  ...state,
}, HANDLERS));

describe('CreateTokenFormHelper', () => {
  it('offers the types and resources, ready to submit', () => {
    const page = render({});

    expect(page.containsInOrder('Chat', 'General', 'Create token')).toBeTrue();
    expect(page.contains(DISABLED_SUBMIT)).toBeFalse();
  });

  it('disables submit while pending', () => {
    expect(render({ pending: true }).contains(DISABLED_SUBMIT)).toBeTrue();
  });

  it('disables submit without a resource', () => {
    expect(render({ resourceId: '' }).contains(DISABLED_SUBMIT)).toBeTrue();
  });

  [
    ['loading', { status: 'loading', items: [], error: null }, 'Loading resources'],
    ['failed', { status: 'failed', items: [], error: 'offline' }, 'offline'],
    ['empty', { status: 'loaded', items: [], error: null }, 'no resources of this type'],
  ].forEach(([name, options, text]) => {
    it(`explains and disables submit when the resources are ${name}`, () => {
      const page = render({ options, resourceId: '' });

      expect(page.contains(text)).toBeTrue();
      expect(page.contains(DISABLED_SUBMIT)).toBeTrue();
    });
  });

  it('shows the errors', () => {
    expect(render({ errors: ['label is bad'] }).containsElement('div', 'label is bad')).toBeTrue();
  });
});
