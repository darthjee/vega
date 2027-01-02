import ChannelListLoader from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/ChannelListLoader.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

describe('ChannelListLoader', () => {
  let callbacks;

  beforeEach(() => {
    callbacks = jasmine.createSpyObj('callbacks', ['onLoaded', 'onError']);
  });

  const load = (list, isActive) => new ChannelListLoader({ list }).load(callbacks, isActive);

  it('reports the channels', async () => {
    await load(async () => [{ id: 1 }]);

    expect(callbacks.onLoaded).toHaveBeenCalledWith([{ id: 1 }]);
  });

  it('reports a failure message', async () => {
    await load(async () => { throw new Error('boom'); });

    expect(callbacks.onError).toHaveBeenCalledWith('boom');
  });

  [
    ['a session-expired rejection', async () => { throw sessionExpiredError(); }],
    ['a request resolving nothing', async () => undefined],
  ].forEach(([label, list]) => {
    it(`stays silent on ${label}`, async () => {
      await load(list);

      expect(callbacks.onLoaded).not.toHaveBeenCalled();
      expect(callbacks.onError).not.toHaveBeenCalled();
    });
  });

  it('ignores late answers', async () => {
    await load(async () => [], () => false);
    await load(async () => { throw new Error('boom'); }, () => false);

    expect(callbacks.onLoaded).not.toHaveBeenCalled();
    expect(callbacks.onError).not.toHaveBeenCalled();
  });
});
