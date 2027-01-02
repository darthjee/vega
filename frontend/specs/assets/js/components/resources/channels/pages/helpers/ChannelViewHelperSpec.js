import ChannelViewHelper from '../../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelViewHelper.jsx';
import ChannelsClient from '../../../../../../../../assets/js/client/ChannelsClient.js';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

describe('ChannelViewHelper', () => {
  const handlers = { onRenamed: () => null, onNotFound: () => null, onLoadOlder: () => null };
  const channel = { id: 7, name: 'deploys' };
  const message = (sequence) => ({
    sequence, author: 'a', content: 'hello', createdAt: '2027-01-01T12:00:00.000Z',
  });
  const render = (state, given = handlers) => renderedOutput(ChannelViewHelper.render({
    channel, messages: [], loadError: null, olderPending: false, olderError: null, ...state,
  }, given));

  const findAll = (node, predicate) => {
    if (Array.isArray(node)) {
      return node.flatMap((child) => findAll(child, predicate));
    }

    if (!node || typeof node !== 'object') {
      return [];
    }

    return [
      ...(predicate(node) ? [node] : []),
      ...findAll(node.props?.children, predicate),
    ];
  };

  it('shows the loading state', () => {
    expect(render({ channel: null }).contains('Loading')).toBeTrue();
  });

  it('shows only the load error', () => {
    const output = render({ channel: null, loadError: 'boom' });

    expect(output.contains('boom')).toBeTrue();
    expect(output.contains('Loading')).toBeFalse();
  });

  it('shows the name, id, token page link and rename form, with no message input', () => {
    const output = render({});

    expect(output.containsElement('h1', 'deploys')).toBeTrue();
    expect(output.contains('Channel id: 7')).toBeTrue();
    expect(output.containsAttribute('href', '#/api-tokens')).toBeTrue();
    expect(output.containsElement('button', 'Rename')).toBeTrue();
    expect(output.containsTag('textarea')).toBeFalse();
  });

  it('offers no "load older" on an empty channel', () => {
    expect(render({}).contains('Load older')).toBeFalse();
  });

  it('offers no "load older" once sequence 1 is shown', () => {
    expect(render({ messages: [message(1)] }).contains('Load older')).toBeFalse();
  });

  it('offers "load older" with its error, disabled while pending', () => {
    const output = render({ messages: [message(30)], olderPending: true, olderError: 'boom' });

    expect(output.contains('Load older')).toBeTrue();
    expect(output.contains('disabled')).toBeTrue();
    expect(output.contains('boom')).toBeTrue();
  });

  it('shows a notice only while the live feed is failing', () => {
    expect(render({}).contains('Retrying')).toBeFalse();
    expect(render({ connectionLost: true }).contains('Retrying')).toBeTrue();
  });

  it('wires "load older" and rename', async () => {
    const onLoadOlder = jasmine.createSpy('onLoadOlder');
    spyOn(ChannelsClient, 'rename').and.resolveTo({});
    const element = ChannelViewHelper.render({
      channel, messages: [message(30)], loadError: null, olderPending: false, olderError: null,
    }, { ...handlers, onLoadOlder });
    const channelParts = element.props.children;

    const [button] = findAll(channelParts, (node) => node.type === 'button');
    const [form] = findAll(channelParts, (node) => Boolean(node.props?.request));

    button.props.onClick();
    await form.props.request('ops');

    expect(onLoadOlder).toHaveBeenCalledWith(30);
    expect(ChannelsClient.rename).toHaveBeenCalledWith(7, 'ops');
  });
});
