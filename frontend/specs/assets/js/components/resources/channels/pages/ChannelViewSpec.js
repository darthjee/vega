import React from 'react';
import ChannelView from '../../../../../../../assets/js/components/resources/channels/pages/ChannelView.jsx';
import ChannelViewHelper from '../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelViewHelper.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

describe('ChannelView', () => {
  it('renders the page through the helper', () => {
    spyOn(ChannelViewHelper, 'render').and.callThrough();

    renderedOutput(React.createElement(ChannelView, { channelId: 7 }));

    expect(ChannelViewHelper.render).toHaveBeenCalled();
  });
});
