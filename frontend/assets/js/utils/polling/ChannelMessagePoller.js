import ChannelsClient from '../../client/ChannelsClient.js';
import { isSessionExpired } from '../../client/isSessionExpired.js';

/** Wait between the end of a read and the start of the next one. */
export const FEED_INTERVAL_MS = 5000;

/** Longest wait after consecutive failures. */
export const MAX_FEED_INTERVAL_MS = 60000;

const READ_LIMIT = 50;

/**
 * Live feed of a channel: bounded cursor-based reads on a `setTimeout` cadence.
 *
 * @description One read is in flight at a time and the next one is scheduled after it ends: at
 * once while `hasMore`, otherwise after {@link FEED_INTERVAL_MS}. A failure reports a notice and
 * doubles the wait, up to {@link MAX_FEED_INTERVAL_MS}; a success restores it. A `404` stops the
 * poller and reports Not-found; an expired session stops it silently. Nothing is scheduled while
 * the document is hidden, and a read starts at once when it is visible again.
 */
export default class ChannelMessagePoller {
  #options;

  #cursor;

  #wait = FEED_INTERVAL_MS;

  #timer = null;

  #inFlight = false;

  #stopped = false;

  #visibilityListener = () => this.#onVisibilityChange();

  /**
   * Create a poller for one channel.
   *
   * @param {{channelId: number, cursor: number, client: (object|undefined),
   *   document: (object|undefined), onMessages: Function, onNotice: Function,
   *   onNotFound: Function}} options - The channel, the starting cursor, the callbacks
   *   (`onMessages` receives the new messages and `onNotice` whether the feed is failing) and,
   *   for specs, the HTTP client and the document.
   */
  constructor(options) {
    this.#options = { client: ChannelsClient, document: globalThis.document, ...options };
    this.#cursor = options.cursor;
  }

  /**
   * Start the feed. A no-op once stopped.
   *
   * @param {boolean} [hasMore] - Whether the first read starts at once.
   * @returns {void} Nothing.
   */
  start(hasMore = false) {
    if (this.#stopped) {
      return;
    }

    this.#options.document.addEventListener('visibilitychange', this.#visibilityListener);
    this.#schedule(hasMore ? 0 : this.#wait);
  }

  /**
   * Stop the feed: clear the timer and the listener. A later answer is ignored.
   *
   * @returns {void} Nothing.
   */
  stop() {
    this.#stopped = true;
    this.#clearTimer();
    this.#options.document.removeEventListener('visibilitychange', this.#visibilityListener);
  }

  /**
   * Tell whether the document is hidden.
   *
   * @returns {boolean} True while the browser tab is hidden.
   */
  #hidden() {
    return this.#options.document.visibilityState === 'hidden';
  }

  /**
   * Cancel the pending timer, if any.
   *
   * @returns {void} Nothing.
   */
  #clearTimer() {
    clearTimeout(this.#timer);
    this.#timer = null;
  }

  /**
   * Schedule the next read, unless stopped or hidden.
   *
   * @param {number} delay - The wait, in milliseconds.
   * @returns {void} Nothing.
   */
  #schedule(delay) {
    this.#clearTimer();

    if (this.#stopped || this.#hidden()) {
      return;
    }

    this.#timer = setTimeout(() => this.#read(), delay);
  }

  /**
   * Pause while hidden; read at once when visible again, unless a read is in flight.
   *
   * @returns {void} Nothing.
   */
  #onVisibilityChange() {
    this.#clearTimer();

    if (!this.#hidden() && !this.#inFlight && !this.#stopped) {
      this.#read();
    }
  }

  /**
   * Perform one read and handle its outcome.
   *
   * @returns {Promise<void>} Resolves once handled.
   */
  async #read() {
    const { client, channelId } = this.#options;

    this.#inFlight = true;

    try {
      const page = await client.listMessages(channelId, {
        after: this.#cursor, limit: READ_LIMIT,
      });

      this.#inFlight = false;
      this.#apply(page);
    } catch (error) {
      this.#inFlight = false;
      this.#fail(error);
    }
  }

  /**
   * Apply a successful read. A read resolving nothing is an expired session.
   *
   * @param {object} [page] - The message page.
   * @returns {void} Nothing.
   */
  #apply(page) {
    if (this.#stopped) {
      return;
    }

    if (!page) {
      this.stop();
      return;
    }

    this.#cursor = page.nextCursor;
    this.#wait = FEED_INTERVAL_MS;
    this.#options.onNotice(false);

    if (page.messages.length > 0) {
      this.#options.onMessages(page.messages);
    }

    this.#schedule(page.hasMore ? 0 : this.#wait);
  }

  /**
   * Handle a failed read (see the class description).
   *
   * @param {Error & {status?: number}} error - The client's error.
   * @returns {void} Nothing.
   */
  #fail(error) {
    if (this.#stopped) {
      return;
    }

    if (isSessionExpired(error)) {
      this.stop();
      return;
    }

    if (error.status === 404) {
      this.stop();
      this.#options.onNotFound();
      return;
    }

    this.#wait = Math.min(this.#wait * 2, MAX_FEED_INTERVAL_MS);
    this.#options.onNotice(true);
    this.#schedule(this.#wait);
  }
}

/**
 * Build the effect running the live feed of a channel. Exported so specs can run it without a
 * React renderer.
 *
 * @param {object} options - The {@link ChannelMessagePoller} options.
 * @param {boolean} hasMore - Whether the first read starts at once.
 * @returns {Function} Effect callback, returning a cleanup which stops the poller.
 */
export function buildChannelFeedEffect(options, hasMore) {
  return () => {
    const poller = new ChannelMessagePoller(options);

    poller.start(hasMore);

    return () => poller.stop();
  };
}
