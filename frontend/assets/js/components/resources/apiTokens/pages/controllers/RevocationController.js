import ApiTokensClient from '../../../../../client/ApiTokensClient.js';
import { dispatchApiTokenError } from './apiTokenErrors.js';

/**
 * Ask the user to confirm, SSR-safe (without a `window`, nothing is confirmed).
 *
 * @param {string} message - The question to ask.
 * @returns {boolean} Whether the user confirmed.
 */
function windowConfirm(message) {
  return typeof window !== 'undefined' && window.confirm(message);
}

/**
 * Build the revocation question.
 *
 * @param {string} label - The token label.
 * @returns {string} The confirmation message.
 */
export function revokeConfirmMessage(label) {
  return `Revoke the token "${label}"? Anything using this token stops working. Requests already `
    + 'in progress may still complete. This cannot be undone.';
}

/**
 * Controller of the token revocation.
 *
 * @description After a confirmation, a success removes the row and closes the secret panel of
 * that token. A `404` (the token is gone) does the same by refetching the list; a `403` reports
 * Forbidden and any other failure its message. A session-expired rejection reports nothing.
 */
export default class RevocationController {
  #pending = new Set();

  /**
   * Create a revocation controller.
   *
   * @param {object} options - Controller dependencies.
   * @param {Function} options.setTokens - React state setter for the listed tokens.
   * @param {Function} options.setSecret - React state setter for the shown secret.
   * @param {Function} options.setPendingIds - React state setter for the ids being revoked.
   * @param {Function} options.setActionError - React state setter for the action error.
   * @param {Function} options.onForbidden - Called on a `403`.
   * @param {Function} options.reload - Refetches the list; called as `reload(context)`.
   * @param {Function} [options.confirm] - Confirmation override, for testability.
   * @param {typeof ApiTokensClient} [options.client] - HTTP client override, for testability.
   */
  constructor({
    setTokens, setSecret, setPendingIds, setActionError, onForbidden, reload,
    confirm = windowConfirm, client = ApiTokensClient,
  }) {
    this.setTokens = setTokens;
    this.setSecret = setSecret;
    this.setPendingIds = setPendingIds;
    this.setActionError = setActionError;
    this.onForbidden = onForbidden;
    this.reload = reload;
    this.confirm = confirm;
    this.client = client;
  }

  /**
   * Revoke a token, after confirmation.
   *
   * @param {object} context - The active owner context.
   * @param {{id: number, label: string}} token - The token to revoke.
   * @returns {Promise<void>} Resolves once handled.
   */
  async revoke(context, { id, label }) {
    if (this.#pending.has(id) || !this.confirm(revokeConfirmMessage(label))) {
      return;
    }

    this.#markPending(id, true);
    this.setActionError(null);

    try {
      if (await this.client.revoke(context, id)) {
        this.setTokens((tokens) => tokens.filter((token) => token.id !== id));
        this.#closeSecret(id);
      }
    } catch (error) {
      await this.#handleError(error, context, id);
    } finally {
      this.#markPending(id, false);
    }
  }

  /**
   * Record whether a token's revocation is in flight.
   *
   * @param {number} id - The token id.
   * @param {boolean} pending - The new value.
   * @returns {void} Nothing.
   */
  #markPending(id, pending) {
    if (pending) {
      this.#pending.add(id);
    } else {
      this.#pending.delete(id);
    }

    this.setPendingIds(new Set(this.#pending));
  }

  /**
   * Close the secret panel when it belongs to the given token.
   *
   * @param {number} id - The revoked token's id.
   * @returns {void} Nothing.
   */
  #closeSecret(id) {
    this.setSecret((secret) => (secret?.id === id ? null : secret));
  }

  /**
   * Report a failed revocation.
   *
   * @param {Error & {status?: number}} error - The client's error.
   * @param {object} context - The active owner context.
   * @param {number} id - The token id.
   * @returns {Promise<void>} Resolves once handled.
   */
  async #handleError(error, context, id) {
    let refetch = false;

    dispatchApiTokenError(error, {
      onNotFound: () => { refetch = true; },
      onForbidden: () => this.onForbidden(),
      onError: (failure) => this.setActionError(failure.message),
    });

    if (refetch) {
      this.#closeSecret(id);
      await this.reload(context);
    }
  }
}
