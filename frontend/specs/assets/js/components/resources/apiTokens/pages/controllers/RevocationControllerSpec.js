import RevocationController, { revokeConfirmMessage } from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/RevocationController.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';
import { installFakeWindow, uninstallFakeWindow } from '../../../../../../../support/fakeWindow.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];
const TOKEN = { id: 2, label: 'agent' };

describe('RevocationController', () => {
  let deps;
  let tokens;
  let secret;
  let controller;

  beforeEach(() => {
    tokens = [{ id: 1 }, { id: 2 }];
    secret = { id: 2, token: 'raw' };
    deps = jasmine.createSpyObj('deps', ['setPendingIds', 'setActionError', 'onForbidden', 'reload', 'confirm']);
    deps.confirm.and.returnValue(true);
    deps.client = jasmine.createSpyObj('client', ['revoke']);
    deps.client.revoke.and.resolveTo({});
    deps.setTokens = (update) => { tokens = update(tokens); };
    deps.setSecret = (update) => { secret = update(secret); };
    controller = new RevocationController({ ...deps });
  });

  afterEach(() => {
    uninstallFakeWindow();
  });

  it('asks about the label and the consequences', () => {
    const message = revokeConfirmMessage('agent');

    ['"agent"', 'stops working', 'may still complete', 'cannot be undone']
      .forEach((text) => expect(message).toContain(text));
  });

  CONTEXTS.forEach((context) => {
    describe(`in the ${context.kind} context`, () => {
      it('sends nothing when cancelled', async () => {
        deps.confirm.and.returnValue(false);

        await controller.revoke(context, TOKEN);

        expect(deps.client.revoke).not.toHaveBeenCalled();
        expect(tokens.length).toBe(2);
      });

      it('removes the row and closes its secret panel when accepted', async () => {
        await controller.revoke(context, TOKEN);

        expect(deps.client.revoke).toHaveBeenCalledWith(context, 2);
        expect(tokens).toEqual([{ id: 1 }]);
        expect(secret).toBeNull();
        expect(deps.setPendingIds.calls.allArgs()).toEqual([[new Set([2])], [new Set()]]);
      });

      it('keeps the secret panel of another token', async () => {
        await controller.revoke(context, { id: 1, label: 'x' });

        expect(secret).toEqual({ id: 2, token: 'raw' });
      });

      it('refetches the list on a 404', async () => {
        deps.client.revoke.and.rejectWith(new ApiError(404, 'gone'));

        await controller.revoke(context, TOKEN);

        expect(deps.reload).toHaveBeenCalledWith(context);
        expect(secret).toBeNull();
      });

      it('reports a 403 as forbidden', async () => {
        deps.client.revoke.and.rejectWith(new ApiError(403, 'no'));

        await controller.revoke(context, TOKEN);

        expect(deps.onForbidden).toHaveBeenCalled();
      });

      it('shows another error, keeping the row', async () => {
        deps.client.revoke.and.rejectWith(new Error('offline'));

        await controller.revoke(context, TOKEN);

        expect(deps.setActionError).toHaveBeenCalledWith('offline');
        expect(tokens.length).toBe(2);
        expect(deps.client.revoke).toHaveBeenCalledTimes(1);
      });

      it('stays silent on an expired session', async () => {
        deps.client.revoke.and.rejectWith(sessionExpiredError());

        await controller.revoke(context, TOKEN);

        expect(deps.setActionError.calls.allArgs()).toEqual([[null]]);
        expect(deps.onForbidden).not.toHaveBeenCalled();
        expect(deps.reload).not.toHaveBeenCalled();
      });
    });
  });

  it('ignores a second revoke of a pending token', async () => {
    await Promise.all([controller.revoke(CONTEXTS[0], TOKEN), controller.revoke(CONTEXTS[0], TOKEN)]);

    expect(deps.client.revoke).toHaveBeenCalledTimes(1);
  });

  it('asks through window.confirm by default', async () => {
    const confirm = jasmine.createSpy('confirm').and.returnValue(false);
    installFakeWindow({ confirm });

    await new RevocationController({ ...deps, confirm: undefined }).revoke(CONTEXTS[0], TOKEN);

    expect(confirm).toHaveBeenCalledWith(revokeConfirmMessage('agent'));
  });
});
