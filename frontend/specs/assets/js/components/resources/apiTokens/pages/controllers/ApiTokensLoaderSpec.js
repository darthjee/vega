import ApiTokensLoader from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/ApiTokensLoader.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];

describe('ApiTokensLoader', () => {
  let client;
  let callbacks;
  let loader;

  beforeEach(() => {
    client = jasmine.createSpyObj('client', ['list']);
    callbacks = jasmine.createSpyObj('callbacks', ['onLoaded', 'onNotFound', 'onForbidden', 'onError']);
    loader = new ApiTokensLoader(client);
  });

  CONTEXTS.forEach((context) => {
    describe(`in the ${context.kind} context`, () => {
      it('reports the loaded tokens', async () => {
        client.list.and.resolveTo([{ id: 1 }]);

        await loader.load(context, callbacks);

        expect(client.list).toHaveBeenCalledWith(context);
        expect(callbacks.onLoaded).toHaveBeenCalledWith([{ id: 1 }]);
      });

      it('reports a 404 as not found', async () => {
        client.list.and.rejectWith(new ApiError(404, 'gone'));

        await loader.load(context, callbacks);

        expect(callbacks.onNotFound).toHaveBeenCalled();
      });

      it('reports a 403 as forbidden', async () => {
        client.list.and.rejectWith(new ApiError(403, 'no'));

        await loader.load(context, callbacks);

        expect(callbacks.onForbidden).toHaveBeenCalled();
      });

      it('reports the message of another failure', async () => {
        client.list.and.rejectWith(new Error('offline'));

        await loader.load(context, callbacks);

        expect(callbacks.onError).toHaveBeenCalledWith('offline');
      });

      it('stays silent on an expired session', async () => {
        client.list.and.rejectWith(sessionExpiredError());

        await loader.load(context, callbacks);

        Object.values(callbacks).forEach((callback) => expect(callback).not.toHaveBeenCalled());
      });
    });
  });

  it('ignores a late answer', async () => {
    client.list.and.resolveTo([]);

    await loader.load(CONTEXTS[0], callbacks, () => false);

    expect(callbacks.onLoaded).not.toHaveBeenCalled();
  });

  it('ignores a late failure', async () => {
    client.list.and.rejectWith(new Error('offline'));

    await loader.load(CONTEXTS[0], callbacks, () => false);

    expect(callbacks.onError).not.toHaveBeenCalled();
  });
});
