import ChannelsHelper from '../../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelsHelper.jsx';
import ChannelNameForm from '../../../../../../../../assets/js/components/resources/channels/pages/ChannelNameForm.jsx';
import ChannelsClient from '../../../../../../../../assets/js/client/ChannelsClient.js';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

describe('ChannelsHelper', () => {
  const onCreated = () => null;
  const page = (state) => ChannelsHelper.render(
    { channels: null, loadError: null, ...state }, { onCreated },
  );
  const render = (state) => renderedOutput(page(state));

  it('shows the loading state, without the form', () => {
    const output = render({});

    expect(output.contains('Loading')).toBeTrue();
    expect(output.containsTag('form')).toBeFalse();
  });

  it('shows the load error', () => {
    expect(render({ loadError: 'boom' }).contains('boom')).toBeTrue();
  });

  it('shows the empty state with the create form', () => {
    const output = render({ channels: [] });

    expect(output.contains('No channels yet.')).toBeTrue();
    expect(output.containsTag('form')).toBeTrue();
  });

  it('lists the channels with a link and the creation date', () => {
    const createdAt = '2027-01-01T12:00:00.000Z';
    const output = render({ channels: [{ id: 7, name: 'deploys', createdAt }] });

    expect(output.containsAttribute('href', '#/channels/7')).toBeTrue();
    expect(output.containsElement('a', 'deploys')).toBeTrue();
    expect(output.containsElement('td', new Date(createdAt).toLocaleString())).toBeTrue();
  });

  it('creates through the client and clears the form', async () => {
    spyOn(ChannelsClient, 'create').and.resolveTo({ id: 1 });
    const form = page({ channels: [] }).props.children[1];

    await form.props.request('deploys');

    expect(form.type).toBe(ChannelNameForm);
    expect(form.props.onSuccess).toBe(onCreated);
    expect(form.props.clearOnSuccess).toBeTrue();
    expect(ChannelsClient.create).toHaveBeenCalledWith('deploys');
  });
});
