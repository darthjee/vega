import React from 'react';
import useChannel from '../../../../../../../../assets/js/components/resources/channels/pages/hooks/useChannel.js';
import ChannelsClient from '../../../../../../../../assets/js/client/ChannelsClient.js';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

describe('useChannel', () => {
  const capture = () => {
    let captured;
    const Probe = () => {
      captured = useChannel(7);
      return null;
    };

    renderedOutput(React.createElement(Probe));

    return captured;
  };

  it('starts loading, with no messages', () => {
    expect(capture().state).toEqual({
      notFound: false,
      channel: null,
      messages: [],
      loadError: null,
      olderPending: false,
      olderError: null,
      connectionLost: false,
    });
  });

  it('wires the handlers', async () => {
    spyOn(ChannelsClient, 'listMessages').and.resolveTo({ messages: [] });
    const { handlers } = capture();

    handlers.onNotFound();
    handlers.onRenamed({ name: 'ops' });
    await handlers.onLoadOlder(30);

    expect(ChannelsClient.listMessages).toHaveBeenCalledWith(7, { after: 0, limit: 29 });
  });
});
