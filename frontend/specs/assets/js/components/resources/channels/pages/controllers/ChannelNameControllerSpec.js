import ChannelNameController from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/ChannelNameController.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

describe('ChannelNameController', () => {
  let setters;
  let outcomes;
  let controller;

  beforeEach(() => {
    setters = jasmine.createSpyObj('setters', ['setPending', 'setErrors']);
    outcomes = jasmine.createSpyObj('outcomes', ['onSuccess', 'clear', 'onNotFound']);
    controller = new ChannelNameController(setters);
  });

  const failing = (error) => async () => { throw error; };

  it('sends the trimmed name, then clears and reports the channel', async () => {
    const request = jasmine.createSpy('request').and.resolveTo({ id: 1 });

    await controller.submit('  deploys ', request, outcomes);

    expect(request).toHaveBeenCalledWith('deploys');
    expect(outcomes.clear).toHaveBeenCalled();
    expect(outcomes.onSuccess).toHaveBeenCalledWith({ id: 1 });
    expect(setters.setPending.calls.allArgs()).toEqual([[true], [false]]);
  });

  it('works without a clear callback', async () => {
    const onSuccess = jasmine.createSpy('onSuccess');

    await controller.submit('a', async () => ({ id: 1 }), { onSuccess });

    expect(onSuccess).toHaveBeenCalled();
  });

  it('does not send an invalid name', async () => {
    const request = jasmine.createSpy('request');

    await controller.submit('  ', request, outcomes);

    expect(request).not.toHaveBeenCalled();
    expect(setters.setErrors).toHaveBeenCalledWith(['Name is required']);
  });

  it('ignores a second submit while one is pending', async () => {
    const request = jasmine.createSpy('request').and.resolveTo({ id: 1 });

    await Promise.all([
      controller.submit('a', request, outcomes),
      controller.submit('a', request, outcomes),
    ]);

    expect(request).toHaveBeenCalledTimes(1);
  });

  [
    ['the details of a 400', new ApiError(400, 'Invalid', 'VALIDATION_FAILED', ['name bad']), ['name bad']],
    ['the message of a 400 without details', new ApiError(400, 'Invalid'), ['Invalid']],
    ['any other message', new ApiError(500, 'Boom'), ['Boom']],
  ].forEach(([label, error, expected]) => {
    it(`shows ${label}, keeping the value`, async () => {
      await controller.submit('a', failing(error), outcomes);

      expect(setters.setErrors).toHaveBeenCalledWith(expected);
      expect(outcomes.clear).not.toHaveBeenCalled();
    });
  });

  it('reports a 404 as Not-found', async () => {
    await controller.submit('a', failing(new ApiError(404, 'Not found')), outcomes);

    expect(outcomes.onNotFound).toHaveBeenCalled();
  });

  it('stays silent on an expired session', async () => {
    await controller.submit('a', failing(sessionExpiredError()), outcomes);
    await controller.submit('a', async () => undefined, outcomes);

    expect(setters.setErrors.calls.allArgs()).toEqual([[[]], [[]]]);
    expect(outcomes.onSuccess).not.toHaveBeenCalled();
  });
});
