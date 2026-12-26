import CreateTokenController from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/CreateTokenController.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];
const FIELDS = { label: ' agent ', resourceType: 'chat', resourceId: '3' };

describe('CreateTokenController', () => {
  let deps;
  let controller;

  beforeEach(() => {
    deps = jasmine.createSpyObj('deps', [
      'setPending', 'setErrors', 'clear', 'onCreated', 'onNotFound', 'onForbidden',
    ]);
    deps.client = jasmine.createSpyObj('client', ['create']);
    controller = new CreateTokenController({ ...deps });
  });

  CONTEXTS.forEach((context) => {
    describe(`in the ${context.kind} context`, () => {
      it('creates the token, with a numeric resource id, then clears the form', async () => {
        deps.client.create.and.resolveTo({ id: 1, token: 'secret' });

        await controller.submit(context, FIELDS);

        expect(deps.client.create).toHaveBeenCalledWith(
          context, { label: 'agent', resourceType: 'chat', resourceId: 3 },
        );
        expect(deps.onCreated).toHaveBeenCalledWith({ id: 1, token: 'secret' });
        expect(deps.clear).toHaveBeenCalled();
        expect(deps.setPending.calls.allArgs()).toEqual([[true], [false]]);
      });

      it('shows the validation messages of a 400, keeping the form', async () => {
        deps.client.create.and.rejectWith(new ApiError(400, 'bad', 'VALIDATION_FAILED', ['label is bad']));

        await controller.submit(context, FIELDS);

        expect(deps.setErrors).toHaveBeenCalledWith(['label is bad']);
        expect(deps.clear).not.toHaveBeenCalled();
      });

      it('reports a 404 as not found', async () => {
        deps.client.create.and.rejectWith(new ApiError(404, 'gone'));

        await controller.submit(context, FIELDS);

        expect(deps.onNotFound).toHaveBeenCalled();
      });

      it('reports a 403 as forbidden', async () => {
        deps.client.create.and.rejectWith(new ApiError(403, 'no'));

        await controller.submit(context, FIELDS);

        expect(deps.onForbidden).toHaveBeenCalled();
      });

      it('shows a network error without retrying', async () => {
        deps.client.create.and.rejectWith(new Error('offline'));

        await controller.submit(context, FIELDS);

        expect(deps.setErrors).toHaveBeenCalledWith(['offline']);
        expect(deps.client.create).toHaveBeenCalledTimes(1);
        expect(deps.clear).not.toHaveBeenCalled();
      });

      it('stays silent on an expired session', async () => {
        deps.client.create.and.rejectWith(sessionExpiredError());

        await controller.submit(context, FIELDS);

        expect(deps.setErrors.calls.allArgs()).toEqual([[[]]]);
        expect(deps.onNotFound).not.toHaveBeenCalled();
        expect(deps.onForbidden).not.toHaveBeenCalled();
      });
    });
  });

  it('shows the message of a 400 without details', async () => {
    deps.client.create.and.rejectWith(new ApiError(400, 'bad'));

    await controller.submit(CONTEXTS[0], FIELDS);

    expect(deps.setErrors).toHaveBeenCalledWith(['bad']);
  });

  ['   ', 'a'.repeat(256)].forEach((label) => {
    it(`does not send an invalid label of length ${label.length}`, async () => {
      await controller.submit(CONTEXTS[0], { ...FIELDS, label });

      expect(deps.client.create).not.toHaveBeenCalled();
      expect(deps.setErrors).toHaveBeenCalledWith([jasmine.stringContaining('Label')]);
    });
  });

  it('does not send without a resource', async () => {
    await controller.submit(CONTEXTS[0], { ...FIELDS, resourceId: '' });

    expect(deps.client.create).not.toHaveBeenCalled();
  });

  it('cannot submit twice while pending', async () => {
    deps.client.create.and.resolveTo({ id: 1 });

    await Promise.all([controller.submit(CONTEXTS[0], FIELDS), controller.submit(CONTEXTS[0], FIELDS)]);

    expect(deps.client.create).toHaveBeenCalledTimes(1);
  });
});
