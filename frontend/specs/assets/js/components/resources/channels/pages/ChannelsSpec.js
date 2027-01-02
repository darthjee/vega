import React from 'react';
import Channels from '../../../../../../../assets/js/components/resources/channels/pages/Channels.jsx';
import ChannelsHelper from '../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelsHelper.jsx';
import { renderCapturingHandlers } from '../../../../../../support/renderCapturingHandlers.js';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

describe('Channels', () => {
  it('starts loading', () => {
    expect(renderedOutput(React.createElement(Channels)).contains('Loading')).toBeTrue();
  });

  it('hands the helper an onCreated handler', () => {
    const handlers = renderCapturingHandlers(Channels, ChannelsHelper);

    expect(() => handlers.onCreated({ id: 1 })).not.toThrow();
  });
});
