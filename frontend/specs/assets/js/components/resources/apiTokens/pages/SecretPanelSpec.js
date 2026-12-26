import React from 'react';
import SecretPanel from '../../../../../../../assets/js/components/resources/apiTokens/pages/SecretPanel.jsx';
import SecretPanelHelper from '../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/SecretPanelHelper.jsx';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

const render = (secret, onDismiss) => renderedOutput(
  React.createElement(SecretPanel, { secret, onDismiss }),
);

describe('SecretPanel', () => {
  it('renders nothing without a secret', () => {
    expect(render(null).isEmpty()).toBeTrue();
  });

  it('renders the secret', () => {
    expect(render({ id: 1, token: 'raw' }).containsAttribute('value', 'raw')).toBeTrue();
  });

  it('wires copy and dismiss', async () => {
    let handlers;
    const onDismiss = jasmine.createSpy('onDismiss');
    spyOn(SecretPanelHelper, 'render').and.callFake((_state, given) => {
      handlers = given;
      return React.createElement('div');
    });
    render({ id: 1, token: 'raw' }, onDismiss);

    await handlers.onCopy();
    handlers.onDismiss();

    expect(onDismiss).toHaveBeenCalled();
  });
});
