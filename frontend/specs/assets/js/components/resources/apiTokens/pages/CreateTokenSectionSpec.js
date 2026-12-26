import React from 'react';
import CreateTokenSection from '../../../../../../../assets/js/components/resources/apiTokens/pages/CreateTokenSection.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

const render = (props) => renderedOutput(React.createElement(CreateTokenSection, {
  context: { kind: 'personal' }, registry: [], ...props,
}));

describe('CreateTokenSection', () => {
  it('renders nothing when creation is not offered', () => {
    expect(render({ visible: false }).isEmpty()).toBeTrue();
  });

  it('explains an empty registry', () => {
    expect(render({ visible: true }).contains('cannot be created')).toBeTrue();
  });

  it('renders the form for a registered type', () => {
    const registry = [{ type: 'chat', displayName: 'Chat' }];

    expect(render({ visible: true, registry }).containsTag('form')).toBeTrue();
  });
});
