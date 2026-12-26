import { isSessionExpired } from '../../../../../client/isSessionExpired.js';

/** Blocking outcomes of a token page request, which take over the whole view. */
export const API_TOKENS_STATUS = Object.freeze({
  NOT_FOUND: 'not-found',
  FORBIDDEN: 'forbidden',
});

const STATUS_OUTCOMES = new Map([
  [404, (outcomes) => outcomes.onNotFound],
  [403, (outcomes) => outcomes.onForbidden],
  [400, (outcomes) => outcomes.onValidation],
]);

/**
 * Route a failed API token request to the matching outcome callback.
 *
 * @description A session-expired rejection calls nothing; a `404` calls `onNotFound`, a `403`
 * `onForbidden` and a `400` `onValidation`. Any other error, or a status whose callback was not
 * supplied, calls `onError`. Every callback receives the error.
 * @param {Error & {status?: number}} error - The error thrown by the client.
 * @param {{onError: Function, onNotFound: (Function|undefined),
 *   onForbidden: (Function|undefined), onValidation: (Function|undefined)}} outcomes - The
 *   outcome callbacks.
 * @returns {void} Nothing.
 */
export function dispatchApiTokenError(error, outcomes) {
  if (isSessionExpired(error)) {
    return;
  }

  (STATUS_OUTCOMES.get(error.status)?.(outcomes) ?? outcomes.onError)(error);
}
