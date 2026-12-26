import { dispatchApiTokenError } from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/apiTokenErrors.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

describe('dispatchApiTokenError', () => {
  let outcomes;

  beforeEach(() => {
    outcomes = jasmine.createSpyObj('outcomes', ['onError', 'onNotFound', 'onForbidden', 'onValidation']);
  });

  [[404, 'onNotFound'], [403, 'onForbidden'], [400, 'onValidation'], [500, 'onError']]
    .forEach(([status, name]) => {
      it(`routes a ${status} to ${name}`, () => {
        const error = new ApiError(status, 'boom');

        dispatchApiTokenError(error, outcomes);

        expect(outcomes[name]).toHaveBeenCalledWith(error);
      });
    });

  it('falls back to onError for a status without a callback', () => {
    const onError = jasmine.createSpy('onError');

    dispatchApiTokenError(new ApiError(404, 'gone'), { onError });

    expect(onError).toHaveBeenCalled();
  });

  it('stays silent on an expired session', () => {
    dispatchApiTokenError(sessionExpiredError(), outcomes);

    Object.values(outcomes).forEach((outcome) => expect(outcome).not.toHaveBeenCalled());
  });
});
