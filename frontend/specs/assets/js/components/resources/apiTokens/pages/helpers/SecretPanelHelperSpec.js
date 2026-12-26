import SecretPanelHelper from '../../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/SecretPanelHelper.jsx';
import { renderedOutput } from '../../../../../../../support/renderedOutput.js';

const HANDLERS = { onCopy: () => undefined, onDismiss: () => undefined };

const render = (copyStatus) => renderedOutput(
  SecretPanelHelper.render({ token: 'raw-secret', copyStatus }, HANDLERS),
);

describe('SecretPanelHelper', () => {
  it('shows the secret in a read-only field, with the warning and both buttons', () => {
    const page = render(null);

    expect(page.containsAttribute('value', 'raw-secret')).toBeTrue();
    expect(page.containsAttribute('readOnly', '')).toBeTrue();
    expect(page.contains('cannot be shown again')).toBeTrue();
    expect(page.containsElement('button', 'Copy')).toBeTrue();
    expect(page.containsElement('button', 'Dismiss')).toBeTrue();
  });

  it('reports a successful copy', () => {
    expect(render('copied').contains('Copied.')).toBeTrue();
  });

  it('keeps the field selectable after a failed copy', () => {
    const page = render('failed');

    expect(page.contains('copy it by hand')).toBeTrue();
    expect(page.containsAttribute('value', 'raw-secret')).toBeTrue();
    expect(page.contains('disabled')).toBeFalse();
  });
});
