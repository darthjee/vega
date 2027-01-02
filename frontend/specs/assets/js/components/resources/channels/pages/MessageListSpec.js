import React from 'react';
import MessageList from '../../../../../../../assets/js/components/resources/channels/pages/MessageList.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

describe('MessageList', () => {
  const render = (messages) => renderedOutput(React.createElement(MessageList, { messages }));
  const message = (sequence, content) => ({
    sequence, content, author: 'a', createdAt: '2027-01-01T12:00:00.000Z',
  });

  it('shows the empty state', () => {
    expect(render([]).contains('No messages yet.')).toBeTrue();
  });

  it('lists the messages in order, in a scrollable box', () => {
    const output = render([message(1, 'first'), message(2, 'second')]);

    expect(output.containsInOrder('first', 'second')).toBeTrue();
    expect(output.contains('overflow-anchor:none')).toBeTrue();
    expect(output.contains('No messages yet.')).toBeFalse();
  });
});
