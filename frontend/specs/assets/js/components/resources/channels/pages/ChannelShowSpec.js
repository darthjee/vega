import React from 'react';
import ChannelShow from '../../../../../../../assets/js/components/resources/channels/pages/ChannelShow.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';
import { installFakeWindow, uninstallFakeWindow } from '../../../../../../support/fakeWindow.js';

describe('ChannelShow', () => {
  afterEach(uninstallFakeWindow);

  const renderAt = (hash) => {
    installFakeWindow({ location: { hash } });

    return renderedOutput(React.createElement(ChannelShow));
  };

  it('shows Not found for a malformed id, without any request', () => {
    spyOn(globalThis, 'fetch');

    expect(renderAt('#/channels/abc').contains('Not found')).toBeTrue();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('shows the channel view for a valid id', () => {
    expect(renderAt('#/channels/7').contains('Loading')).toBeTrue();
  });
});
