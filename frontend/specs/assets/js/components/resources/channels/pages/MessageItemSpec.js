import React from 'react';
import MessageItem from '../../../../../../../assets/js/components/resources/channels/pages/MessageItem.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

describe('MessageItem', () => {
  const createdAt = '2027-01-01T12:05:00.000Z';
  const render = (fields) => renderedOutput(React.createElement(MessageItem, {
    message: {
      sequence: 4, author: 'build-agent', content: 'line one\nline two', createdAt, ...fields,
    },
  }));

  it('shows the author as not verified, the time and the content, keeping line breaks', () => {
    const output = render({});

    expect(output.containsElement('strong', 'build-agent')).toBeTrue();
    expect(output.contains('self-chosen, not verified')).toBeTrue();
    expect(output.containsElement('time', new Date(createdAt).toLocaleString())).toBeTrue();
    expect(output.containsElement('div', 'line one\nline two')).toBeTrue();
    expect(output.contains('white-space:pre-wrap')).toBeTrue();
    expect(output.contains('text-break')).toBeTrue();
  });

  it('shows markup in content and author as text, with no link', () => {
    const output = render({
      author: '<b>boss</b>', content: '<img src=x onerror=alert(1)> http://example.com',
    });

    expect(output.contains('&lt;b&gt;boss&lt;/b&gt;')).toBeTrue();
    expect(output.contains('&lt;img src=x onerror=alert(1)&gt;')).toBeTrue();
    expect(output.containsTag('img')).toBeFalse();
    expect(output.containsTag('b>')).toBeFalse();
    expect(output.containsTag('a ')).toBeFalse();
  });
});
