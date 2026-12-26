import ApiTokensClient from '../../../../../client/ApiTokensClient.js';
import { dispatchApiTokenError } from './apiTokenErrors.js';

/**
 * Loads the token list of the token page.
 *
 * @description A `404` reports Not-found and a `403` Forbidden; other failures report their
 * message. A session-expired rejection reports nothing. Answers arriving after `isActive()`
 * turned false are ignored.
 */
export default class ApiTokensLoader {
  #client;

  /**
   * Create a loader.
   *
   * @param {typeof ApiTokensClient} [client] - HTTP client override, for testability.
   */
  constructor(client = ApiTokensClient) {
    this.#client = client;
  }

  /**
   * Fetch the tokens of the context's owner.
   *
   * @param {object} context - The active owner context.
   * @param {{onLoaded: Function, onNotFound: Function, onForbidden: Function,
   *   onError: Function}} callbacks - Outcome callbacks (`onError` receives the message).
   * @param {Function} [isActive] - Liveness check; late answers are dropped once it is false.
   * @returns {Promise<void>} Resolves once the outcome is reported.
   */
  async load(context, callbacks, isActive = () => true) {
    const {
      onLoaded, onNotFound, onForbidden, onError,
    } = callbacks;

    try {
      const tokens = await this.#client.list(context);

      if (isActive()) {
        onLoaded(tokens);
      }
    } catch (error) {
      if (isActive()) {
        dispatchApiTokenError(error, {
          onNotFound: () => onNotFound(),
          onForbidden: () => onForbidden(),
          onError: (failure) => onError(failure.message),
        });
      }
    }
  }
}
