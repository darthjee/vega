import ChannelLoader from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/ChannelLoader.js';
import ApiError from '../../../../../../../../assets/js/client/ApiError.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

describe('ChannelLoader', () => {
  const page = { messages: [], nextCursor: 0, hasMore: false };
  let callbacks;
  let client;

  beforeEach(() => {
    callbacks = jasmine.createSpyObj('callbacks', ['onLoaded', 'onNotFound', 'onError']);
    client = jasmine.createSpyObj('client', ['show', 'listMessages']);
    client.show.and.resolveTo({ id: 7, lastSequence: 120 });
    client.listMessages.and.resolveTo(page);
  });

  const load = (isActive) => new ChannelLoader(client).load(7, callbacks, isActive);
  const silent = () => {
    expect(callbacks.onLoaded).not.toHaveBeenCalled();
    expect(callbacks.onNotFound).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  };

  [[120, 70], [30, 0], [0, 0]].forEach(([lastSequence, after]) => {
    it(`reads the newest 50 messages when lastSequence is ${lastSequence}`, async () => {
      client.show.and.resolveTo({ id: 7, lastSequence });

      await load();

      expect(client.listMessages).toHaveBeenCalledWith(7, { after, limit: 50 });
      expect(callbacks.onLoaded).toHaveBeenCalledWith({ channel: { id: 7, lastSequence }, ...page });
    });
  });

  ['show', 'listMessages'].forEach((method) => {
    it(`reports a 404 of ${method} as Not-found`, async () => {
      client[method].and.rejectWith(new ApiError(404, 'Not found'));

      await load();

      expect(callbacks.onNotFound).toHaveBeenCalled();
    });

    it(`reports any other failure of ${method}`, async () => {
      client[method].and.rejectWith(new ApiError(500, 'Boom'));

      await load();

      expect(callbacks.onError).toHaveBeenCalledWith('Boom');
    });

    it(`stays silent when ${method} finds the session expired`, async () => {
      client[method].and.rejectWith(sessionExpiredError());

      await load();

      silent();
    });

    it(`stays silent when ${method} resolves nothing`, async () => {
      client[method].and.resolveTo(undefined);

      await load();

      silent();
    });
  });

  it('makes no second read once left', async () => {
    await load(() => false);

    expect(client.listMessages).not.toHaveBeenCalled();
    silent();
  });

  it('ignores late answers', async () => {
    const answers = [true, false];

    await load(() => answers.shift());
    client.show.and.rejectWith(new Error('boom'));
    await load(() => false);

    silent();
  });
});
