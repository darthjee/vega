import React from 'react';
import ChannelNameForm from '../../../../../../../assets/js/components/resources/channels/pages/ChannelNameForm.jsx';
import ChannelNameFormHelper from '../../../../../../../assets/js/components/resources/channels/pages/helpers/ChannelNameFormHelper.jsx';
import ChannelNameController from '../../../../../../../assets/js/components/resources/channels/pages/controllers/ChannelNameController.js';
import { renderedOutput } from '../../../../../../support/renderedOutput.js';

describe('ChannelNameForm', () => {
  const capture = (props) => {
    const captured = {};

    spyOn(ChannelNameFormHelper, 'render').and.callFake((state, handlers) => {
      Object.assign(captured, { state, handlers });
      return React.createElement('div');
    });
    renderedOutput(React.createElement(ChannelNameForm, props));

    return captured;
  };

  it('starts with the initial name, idle and without errors', () => {
    expect(capture({ initialName: 'deploys' }).state).toEqual(jasmine.objectContaining({
      name: 'deploys', pending: false, errors: [],
    }));
  });

  [false, true].forEach((clearOnSuccess) => {
    it(`submits through the controller (clearOnSuccess: ${clearOnSuccess})`, async () => {
      spyOn(ChannelNameController.prototype, 'submit').and.resolveTo();
      const request = () => null;
      const onSuccess = () => null;
      const { handlers } = capture({ request, onSuccess, clearOnSuccess });
      const event = jasmine.createSpyObj('event', ['preventDefault']);

      handlers.onChange({ target: { value: 'x' } });
      await handlers.onSubmit(event);

      const [name, sent, outcomes] = ChannelNameController.prototype.submit.calls.mostRecent().args;

      expect(event.preventDefault).toHaveBeenCalled();
      expect([name, sent]).toEqual(['', request]);
      expect(outcomes.onSuccess).toBe(onSuccess);
      expect(typeof outcomes.clear).toBe(clearOnSuccess ? 'function' : 'undefined');
      expect(() => outcomes.clear?.()).not.toThrow();
    });
  });
});
