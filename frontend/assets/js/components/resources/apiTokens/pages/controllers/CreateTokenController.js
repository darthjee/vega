import ApiTokensClient from '../../../../../client/ApiTokensClient.js';
import { validateTokenLabel } from '../../../../../utils/validation/fieldValidators.js';
import { dispatchApiTokenError } from './apiTokenErrors.js';

/**
 * Controller of the token create form.
 *
 * @description An invalid label is not sent, and a second submit is ignored while one is
 * pending. A `400` reports the backend's validation messages, a `404` Not-found, a `403`
 * Forbidden and any other failure its message; a session-expired rejection reports nothing.
 * The form is cleared only after a success.
 */
export default class CreateTokenController {
  #pending = false;

  /**
   * Create a form controller.
   *
   * @param {object} options - Controller dependencies.
   * @param {Function} options.setPending - React state setter for the in-flight flag.
   * @param {Function} options.setErrors - React state setter for the error messages.
   * @param {Function} options.clear - Clears the form.
   * @param {Function} options.onCreated - Receives the created token, with its secret.
   * @param {Function} options.onNotFound - Called on a `404`.
   * @param {Function} options.onForbidden - Called on a `403`.
   * @param {typeof ApiTokensClient} [options.client] - HTTP client override, for testability.
   */
  constructor({
    setPending, setErrors, clear, onCreated, onNotFound, onForbidden, client = ApiTokensClient,
  }) {
    this.setPending = setPending;
    this.setErrors = setErrors;
    this.clear = clear;
    this.onCreated = onCreated;
    this.onNotFound = onNotFound;
    this.onForbidden = onForbidden;
    this.client = client;
  }

  /**
   * Validate and submit the form.
   *
   * @param {object} context - The active owner context.
   * @param {{label: string, resourceType: string, resourceId: string}} fields - The form
   *   values; `resourceId` is the selected option's value.
   * @returns {Promise<void>} Resolves once handled.
   */
  async submit(context, { label, resourceType, resourceId }) {
    if (this.#pending || !resourceId) {
      return;
    }

    const invalid = validateTokenLabel(label).label;

    if (invalid) {
      this.setErrors([invalid]);
      return;
    }

    await this.#send(context, {
      label: label.trim(), resourceType, resourceId: Number(resourceId),
    });
  }

  /**
   * Send the create request and report its outcome.
   *
   * @param {object} context - The active owner context.
   * @param {object} fields - The request fields.
   * @returns {Promise<void>} Resolves once handled.
   */
  async #send(context, fields) {
    this.#markPending(true);
    this.setErrors([]);

    try {
      const created = await this.client.create(context, fields);

      if (created) {
        this.clear();
        this.onCreated(created);
      }
    } catch (error) {
      this.#handleError(error);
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

  /**
   * Report a failed create request.
   *
   * @param {Error & {status?: number, details?: string[]}} error - The client's error.
   * @returns {void} Nothing.
   */
  #handleError(error) {
    dispatchApiTokenError(error, {
      onNotFound: () => this.onNotFound(),
      onForbidden: () => this.onForbidden(),
      onValidation: (failure) => this.setErrors(failure.details ?? [failure.message]),
      onError: (failure) => this.setErrors([failure.message]),
    });
  }
}
