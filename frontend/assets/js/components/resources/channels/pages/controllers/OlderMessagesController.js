import ChannelsClient from '../../../../../client/ChannelsClient.js';
import { isSessionExpired } from '../../../../../client/isSessionExpired.js';
import { HISTORY_PAGE_SIZE } from './messages.js';

/**
 * The read parameters of the page preceding the oldest shown message, never overlapping it.
 *
 * @param {number} oldest - The lowest sequence shown, above `1`.
 * @returns {{after: number, limit: number}} The page bounds.
 */
export function olderPageBounds(oldest) {
  const limit = Math.min(HISTORY_PAGE_SIZE, oldest - 1);

  return { after: oldest - 1 - limit, limit };
}

/**
 * Controller of the "load older" action.
 *
 * @description Only one request is pending at a time. A failure reports its message and allows
 * another try; a session-expired rejection only resets `pending`.
 */
export default class OlderMessagesController {
  #pending = false;

  /**
   * Create a controller.
   *
   * @param {object} options - Controller dependencies.
   * @param {Function} options.setPending - React state setter for the in-flight flag.
   * @param {Function} options.setError - React state setter for the error message.
   * @param {Function} options.onLoaded - Receives the older messages.
   * @param {typeof ChannelsClient} [options.client] - HTTP client override, for testability.
   */
  constructor({
    setPending, setError, onLoaded, client = ChannelsClient,
  }) {
    this.setPending = setPending;
    this.setError = setError;
    this.onLoaded = onLoaded;
    this.client = client;
  }

  /**
   * Read the page before the oldest shown message.
   *
   * @param {number} channelId - The channel id.
   * @param {number} oldest - The lowest sequence shown.
   * @returns {Promise<void>} Resolves once handled.
   */
  async load(channelId, oldest) {
    if (this.#pending || !(oldest > 1)) {
      return;
    }

    this.#markPending(true);
    this.setError(null);

    try {
      const page = await this.client.listMessages(channelId, olderPageBounds(oldest));

      if (page) {
        this.onLoaded(page.messages);
      }
    } catch (error) {
      if (!isSessionExpired(error)) {
        this.setError(error.message);
      }
    } finally {
      this.#markPending(false);
    }
  }

  /**
   * Record whether a request is in flight.
   *
   * @param {boolean} pending - The new value.
   * @returns {void} Nothing.
   */
  #markPending(pending) {
    this.#pending = pending;
    this.setPending(pending);
  }
}
