import ChannelsClient from '../../../../../client/ChannelsClient.js';
import { isSessionExpired } from '../../../../../client/isSessionExpired.js';
import { HISTORY_PAGE_SIZE } from './messages.js';

/**
 * Initial load of the channel page: the detail, then the newest messages.
 *
 * @description A `404` reports Not-found and other failures report their message. A
 * session-expired rejection, or a request resolving nothing, reports nothing. Answers arriving
 * after `isActive()` turned false are ignored.
 */
export default class ChannelLoader {
  #client;

  /**
   * Create a loader.
   *
   * @param {typeof ChannelsClient} [client] - HTTP client override, for testability.
   */
  constructor(client = ChannelsClient) {
    this.#client = client;
  }

  /**
   * Fetch a channel and its newest messages.
   *
   * @param {number} id - The channel id.
   * @param {{onLoaded: Function, onNotFound: Function, onError: Function}} callbacks - Outcome
   *   callbacks; `onLoaded` receives `{ channel, messages, nextCursor, hasMore }` and `onError`
   *   the message.
   * @param {Function} [isActive] - Liveness check; late answers are dropped once it is false.
   * @returns {Promise<void>} Resolves once the outcome is reported.
   */
  async load(id, { onLoaded, onNotFound, onError }, isActive = () => true) {
    try {
      const loaded = await this.#read(id, isActive);

      if (loaded && isActive()) {
        onLoaded(loaded);
      }
    } catch (error) {
      if (!isActive() || isSessionExpired(error)) {
        return;
      }

      if (error.status === 404) {
        onNotFound();
        return;
      }

      onError(error.message);
    }
  }

  /**
   * Read the detail, then the newest page of messages.
   *
   * @param {number} id - The channel id.
   * @param {Function} isActive - Liveness check; no second read is made once it is false.
   * @returns {Promise<object|null>} The channel and its message page, or `null` when there is
   *   nothing to report.
   */
  async #read(id, isActive) {
    const channel = await this.#client.show(id);

    if (!channel || !isActive()) {
      return null;
    }

    const page = await this.#client.listMessages(id, {
      after: Math.max(0, channel.lastSequence - HISTORY_PAGE_SIZE),
      limit: HISTORY_PAGE_SIZE,
    });

    return page ? { channel, ...page } : null;
  }
}
