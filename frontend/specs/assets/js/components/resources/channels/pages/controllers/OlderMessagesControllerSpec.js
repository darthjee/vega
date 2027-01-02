import OlderMessagesController, {
  olderPageBounds,
} from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/OlderMessagesController.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

describe('OlderMessagesController', () => {
  let deps;
  let client;
  let controller;

  beforeEach(() => {
    deps = jasmine.createSpyObj('deps', ['setPending', 'setError', 'onLoaded']);
    client = jasmine.createSpyObj('client', ['listMessages']);
    client.listMessages.and.resolveTo({ messages: [{ sequence: 1 }] });
    controller = new OlderMessagesController({
      setPending: deps.setPending, setError: deps.setError, onLoaded: deps.onLoaded, client,
    });
  });

  [[30, 0, 29], [120, 69, 50], [51, 0, 50], [2, 0, 1]].forEach(([oldest, after, limit]) => {
    it(`reads limit ${limit} after ${after} when the oldest is ${oldest}`, () => {
      expect(olderPageBounds(oldest)).toEqual({ after, limit });
    });
  });

  it('reports the older messages', async () => {
    await controller.load(7, 30);

    expect(client.listMessages).toHaveBeenCalledWith(7, { after: 0, limit: 29 });
    expect(deps.onLoaded).toHaveBeenCalledWith([{ sequence: 1 }]);
    expect(deps.setPending.calls.allArgs()).toEqual([[true], [false]]);
  });

  it('reads nothing once sequence 1 is shown', async () => {
    await controller.load(7, 1);
    await controller.load(7, undefined);

    expect(client.listMessages).not.toHaveBeenCalled();
  });

  it('keeps one request pending', async () => {
    await Promise.all([controller.load(7, 30), controller.load(7, 30)]);

    expect(client.listMessages).toHaveBeenCalledTimes(1);
  });

  it('shows a failure and allows another try', async () => {
    client.listMessages.and.rejectWith(new Error('boom'));

    await controller.load(7, 30);
    await controller.load(7, 30);

    expect(deps.setError).toHaveBeenCalledWith('boom');
    expect(client.listMessages).toHaveBeenCalledTimes(2);
    expect(deps.onLoaded).not.toHaveBeenCalled();
  });

  it('only resets pending on an expired session', async () => {
    client.listMessages.and.rejectWith(sessionExpiredError());

    await controller.load(7, 30);
    client.listMessages.and.resolveTo(undefined);
    await controller.load(7, 30);

    expect(deps.setError.calls.allArgs()).toEqual([[null], [null]]);
    expect(deps.onLoaded).not.toHaveBeenCalled();
    expect(deps.setPending.calls.mostRecent().args).toEqual([false]);
  });
});
