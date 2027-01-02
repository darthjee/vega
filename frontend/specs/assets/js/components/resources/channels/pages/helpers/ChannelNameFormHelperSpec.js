import ChannelNameFormHelper from '../../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelNameFormHelper.jsx';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

describe('ChannelNameFormHelper', () => {
  const render = (state) => renderedOutput(ChannelNameFormHelper.render({
    name: 'deploys', pending: false, errors: [], idPrefix: 'x', submitLabel: 'Save', ...state,
  }, { onChange: () => null, onSubmit: () => null }));

  it('renders the value and the submit button, without a maxLength', () => {
    const output = render({});

    expect(output.containsAttribute('value', 'deploys')).toBeTrue();
    expect(output.containsElement('button', 'Save')).toBeTrue();
    expect(output.contains('maxLength')).toBeFalse();
    expect(output.contains('disabled')).toBeFalse();
    expect(output.contains('alert')).toBeFalse();
  });

  it('disables submit while pending and shows the errors', () => {
    const output = render({ pending: true, errors: ['Name is required'] });

    expect(output.contains('disabled')).toBeTrue();
    expect(output.contains('Name is required')).toBeTrue();
  });
});
