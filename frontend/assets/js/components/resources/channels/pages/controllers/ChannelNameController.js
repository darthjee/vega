import { isSessionExpired } from '../../../../../client/isSessionExpired.js';
import { validateChannelName } from '../../../../../utils/validation/fieldValidators.js';

/**
 * Submit flow of the channel name forms (create and rename).
 *
 * @description An invalid name is not sent, and a second submit is ignored while one is pending.
 * A `400` reports the backend's validation messages, a `404` Not-found (when the caller handles
 * it) and any other failure its message; a session-expired rejection reports nothing. The form is
 * cleared only after a success.
 */
export default class ChannelNameController {
  #pending = false;

  /**
   * Create a form controller.
   *
   * @param {object} options - Controller dependencies.
   * @param {Function} options.setPending - React state setter for the in-flight flag.
   * @param {Function} options.setErrors - React state setter for the error messages.
   */
  constructor({ setPending, setErrors }) {
    this.setPending = setPending;
    this.setErrors = setErrors;
  }

  /**
   * Validate the name and run the request with its trimmed value.
   *
   * @param {string} name - The raw name field value.
   * @param {Function} request - Called with the trimmed name; resolves the channel.
   * @param {object} outcomes - `onSuccess` receives the channel; the optional `clear` empties the
   *   form and the optional `onNotFound` handles a `404`.
   * @returns {Promise<void>} Resolves once handled.
   */
  async submit(name, request, outcomes) {
    if (this.#pending) {
      return;
    }

    const invalid = validateChannelName(name).name;

    if (invalid) {
      this.setErrors([invalid]);
      return;
    }

    await this.#send(() => request(name.trim()), outcomes);
  }

  /**
   * Run the request and report its outcome.
   *
   * @param {Function} send - Performs the request.
   * @param {object} outcomes - See {@link ChannelNameController#submit}.
   * @param outcomes.onSuccess
   * @param outcomes.clear
   * @param outcomes.onNotFound
   * @returns {Promise<void>} Resolves once handled.
   */
  async #send(send, { onSuccess, clear, onNotFound }) {
    this.#markPending(true);
    this.setErrors([]);

    try {
      const channel = await send();

      if (channel) {
        clear?.();
        onSuccess(channel);
      }
    } catch (error) {
      this.#handleError(error, onNotFound);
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
   * Report a failed request.
   *
   * @param {Error & {status?: number, details?: string[]}} error - The client's error.
   * @param {Function} [onNotFound] - Handles a `404`.
   * @returns {void} Nothing.
   */
  #handleError(error, onNotFound) {
    if (isSessionExpired(error)) {
      return;
    }

    if (error.status === 404 && onNotFound) {
      onNotFound();
      return;
    }

    const details = error.status === 400 ? error.details : undefined;

    this.setErrors(details ?? [error.message]);
  }
}
