import ApiError from '../../../../../assets/js/client/ApiError.js';
import ChannelMessagePoller, {
  buildChannelFeedEffect,
} from '../../../../../assets/js/utils/polling/ChannelMessagePoller.js';
import { flushMicrotasks as flush } from '../../../../support/flushMicrotasks.js';
import sessionExpiredError from '../../../../support/sessionExpiredError.js';

const page = (nextCursor, { messages = [], hasMore = false } = {}) => ({
  messages, nextCursor, hasMore,
});

describe('ChannelMessagePoller', () => {
  let client;
  let document;
  let callbacks;
  let poller;

  beforeEach(() => {
    jasmine.clock().install();
    client = jasmine.createSpyObj('client', ['listMessages']);
    client.listMessages.and.resolveTo(page(4));
    document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    callbacks = jasmine.createSpyObj('callbacks', ['onMessages', 'onNotice', 'onNotFound']);
    poller = new ChannelMessagePoller({
      channelId: 7,
      cursor: 4,
      client,
      document,
      onMessages: callbacks.onMessages,
      onNotice: callbacks.onNotice,
      onNotFound: callbacks.onNotFound,
    });
  });

  afterEach(() => {
    poller.stop();
    jasmine.clock().uninstall();
  });

  const advance = async (ms) => {
    jasmine.clock().tick(ms);
    await flush();
  };

  const setVisibility = async (visibilityState) => {
    document.visibilityState = visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
  };

  const reads = () => client.listMessages.calls.count();

  const pendingRead = () => {
    let resolve;

    client.listMessages.and.returnValue(new Promise((done) => {
      resolve = done;
    }));

    return async (value) => {
      resolve(value);
      await flush();
    };
  };

  it('reads 5 seconds after the start and after each read, from the last cursor', async () => {
    const messages = [{ sequence: 5 }];
    client.listMessages.and.resolveTo(page(5, { messages }));
    poller.start();

    await advance(4999);
    expect(reads()).toBe(0);

    await advance(1);
    expect(client.listMessages).toHaveBeenCalledWith(7, { after: 4, limit: 50 });
    expect(callbacks.onMessages).toHaveBeenCalledWith(messages);

    await advance(5000);
    expect(client.listMessages.calls.mostRecent().args[1]).toEqual({ after: 5, limit: 50 });
  });

  it('reports no empty page as messages', async () => {
    poller.start();

    await advance(5000);

    expect(callbacks.onMessages).not.toHaveBeenCalled();
  });

  it('drains at once while there is more', async () => {
    client.listMessages.and.returnValues(
      Promise.resolve(page(54, { hasMore: true })), Promise.resolve(page(60)),
    );
    poller.start(true);

    await advance(0);
    await advance(0);
    expect(reads()).toBe(2);

    await advance(4999);
    expect(reads()).toBe(2);
  });

  it('keeps a single read in flight', async () => {
    const answer = pendingRead();
    poller.start();

    await advance(5000);
    await advance(60000);
    await setVisibility('hidden');
    await setVisibility('visible');
    expect(reads()).toBe(1);

    await answer(page(4));
    await advance(5000);
    expect(reads()).toBe(2);
  });

  it('schedules nothing while hidden and reads at once when visible', async () => {
    poller.start();

    await setVisibility('hidden');
    await advance(60000);
    expect(reads()).toBe(0);

    await setVisibility('visible');
    expect(reads()).toBe(1);
  });

  it('applies a read in flight when hidden, scheduling no other', async () => {
    const answer = pendingRead();
    poller.start();
    await advance(5000);

    await setVisibility('hidden');
    await answer(page(5, { messages: [{ sequence: 5 }] }));
    await advance(60000);

    expect(callbacks.onMessages).toHaveBeenCalled();
    expect(reads()).toBe(1);
  });

  it('schedules nothing when started hidden', async () => {
    document.visibilityState = 'hidden';
    poller.start(true);

    await advance(60000);

    expect(reads()).toBe(0);
  });

  it('doubles the wait on failures up to 60 seconds, and restores it on success', async () => {
    client.listMessages.and.rejectWith(new TypeError('offline'));
    poller.start();
    await advance(5000);
    expect(callbacks.onNotice).toHaveBeenCalledWith(true);

    for (const wait of [10000, 20000, 40000, 60000, 60000]) {
      const before = reads();

      await advance(wait - 1);
      expect(reads()).toBe(before);
      await advance(1);
      expect(reads()).toBe(before + 1);
    }

    client.listMessages.and.resolveTo(page(4));
    await advance(60000);
    expect(callbacks.onNotice.calls.mostRecent().args).toEqual([false]);

    const before = reads();
    await advance(5000);
    expect(reads()).toBe(before + 1);
  });

  it('retries after a 5xx, and reads at once when visible during the backoff', async () => {
    client.listMessages.and.rejectWith(new ApiError(503, 'Unavailable'));
    poller.start();
    await advance(5000);

    await setVisibility('hidden');
    await setVisibility('visible');

    expect(reads()).toBe(2);
  });

  [
    ['a 404', () => Promise.reject(new ApiError(404, 'Not found')), 1],
    ['a session-expired rejection', () => Promise.reject(sessionExpiredError()), 0],
    ['a read resolving nothing', () => Promise.resolve(undefined), 0],
  ].forEach(([label, answer, notFound]) => {
    it(`stops for good on ${label}`, async () => {
      client.listMessages.and.callFake(answer);
      poller.start();

      await advance(5000);
      await advance(60000);
      await setVisibility('visible');

      expect(reads()).toBe(1);
      expect(callbacks.onNotFound).toHaveBeenCalledTimes(notFound);
      expect(callbacks.onNotice).not.toHaveBeenCalled();
    });
  });

  [
    ['answer', page(5, { messages: [{ sequence: 5 }] })],
    ['failure', Promise.reject.bind(Promise, new Error('boom'))],
  ].forEach(([label, value]) => {
    it(`ignores a late ${label} once stopped`, async () => {
      let settle;
      client.listMessages.and.returnValue(new Promise((resolve) => {
        settle = resolve;
      }));
      poller.start();
      await advance(5000);

      poller.stop();
      settle(typeof value === 'function' ? value() : value);
      await flush();
      await flush();
      await advance(60000);

      expect(callbacks.onMessages).not.toHaveBeenCalled();
      expect(callbacks.onNotice).not.toHaveBeenCalled();
      expect(reads()).toBe(1);
    });
  });

  it('clears the timer and the listener on stop, and does not restart', async () => {
    poller.start();

    poller.stop();
    poller.start(true);
    await setVisibility('visible');
    await advance(60000);

    expect(reads()).toBe(0);
  });

  it('runs as an effect, stopped by its cleanup', async () => {
    const cleanup = buildChannelFeedEffect({
      channelId: 7, cursor: 0, client, document, ...callbacks,
    }, true)();

    await advance(0);
    cleanup();
    await advance(60000);

    expect(reads()).toBe(1);
  });
});
