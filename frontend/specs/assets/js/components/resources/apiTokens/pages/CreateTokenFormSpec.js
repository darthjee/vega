import React from 'react';
import CreateTokenForm from '../../../../../../../assets/js/components/resources/apiTokens/pages/CreateTokenForm.jsx';
import CreateTokenFormHelper from '../../../../../../../assets/js/components/resources/apiTokens/pages/helpers/CreateTokenFormHelper.jsx';
import CreateTokenController from '../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/CreateTokenController.js';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];
const noop = () => undefined;

describe('CreateTokenForm', () => {
  CONTEXTS.forEach((context) => {
    it(`submits the empty form's fields in the ${context.kind} context`, async () => {
      let captured;
      spyOn(CreateTokenController.prototype, 'submit').and.resolveTo();
      spyOn(CreateTokenFormHelper, 'render').and.callFake((state, handlers) => {
        captured = { state, handlers };
        return React.createElement('div');
      });
      renderedOutput(React.createElement(CreateTokenForm, {
        context, registry: [], onCreated: noop, onNotFound: noop, onForbidden: noop,
      }));
      const event = jasmine.createSpyObj('event', ['preventDefault']);

      await captured.handlers.onSubmit(event);
      ['onLabelChange', 'onTypeChange', 'onResourceChange']
        .forEach((name) => captured.handlers[name]({ target: { value: 'x' } }));

      expect(event.preventDefault).toHaveBeenCalled();
      expect(captured.state.options.status).toBe('idle');
      expect(CreateTokenController.prototype.submit).toHaveBeenCalledWith(
        context, { label: '', resourceType: '', resourceId: '' },
      );
    });
  });
});
