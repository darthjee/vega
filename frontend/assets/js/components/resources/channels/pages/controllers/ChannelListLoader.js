import ChannelsClient from '../../../../../client/ChannelsClient.js';
import { isSessionExpired } from '../../../../../client/isSessionExpired.js';

/**
 * Loads the channel list of the list page.
 *
 * @description A session-expired rejection, or a request resolving nothing, reports nothing;
 * other failures report their message. Answers arriving after `isActive()` turned false are
 * ignored.
 */
export default class ChannelListLoader {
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
   * Fetch the user's channels.
   *
   * @param {{onLoaded: Function, onError: Function}} callbacks - Outcome callbacks (`onError`
   *   receives the message).
   * @param {Function} [isActive] - Liveness check; late answers are dropped once it is false.
   * @returns {Promise<void>} Resolves once the outcome is reported.
   */
  async load({ onLoaded, onError }, isActive = () => true) {
    try {
      const channels = await this.#client.list();

      if (channels && isActive()) {
        onLoaded(channels);
      }
    } catch (error) {
      if (isActive() && !isSessionExpired(error)) {
        onError(error.message);
      }
    }
  }
}
