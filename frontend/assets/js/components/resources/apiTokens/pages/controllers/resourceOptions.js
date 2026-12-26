import { isSessionExpired } from '../../../../../client/isSessionExpired.js';

const IDLE = Object.freeze({ status: 'idle', items: [], error: null });
const LOADING = Object.freeze({ status: 'loading', items: [], error: null });

/**
 * Load the resources a new token can be scoped to.
 *
 * @description Nothing is reported for a session-expired rejection, nor for an answer arriving
 * after `isActive()` turned false (e.g. the type changed).
 * @param {object} context - The active owner context.
 * @param {object} [entry] - The selected registry entry, if any.
 * @param {Function} setResult - Receives `{ entry, status, items, error }`.
 * @param {Function} [isActive] - Liveness check.
 * @returns {Promise<void>} Resolves once handled.
 */
export async function loadResourceOptions(context, entry, setResult, isActive = () => true) {
  if (!entry) {
    return;
  }

  try {
    const items = await entry.loadResources(context);

    if (isActive()) {
      setResult({
        entry, status: 'loaded', items, error: null,
      });
    }
  } catch (error) {
    if (isActive() && !isSessionExpired(error)) {
      setResult({
        entry, status: 'failed', items: [], error: error.message,
      });
    }
  }
}

/**
 * Pick the options to show for the selected type, ignoring a result of another type.
 *
 * @param {object|null} result - The last loader result.
 * @param {object} [entry] - The selected registry entry, if any.
 * @returns {{status: string, items: Array<object>, error: (string|null)}} `idle` without a
 *   selected type, `loading` until the type's own result arrived, otherwise the result.
 */
export function currentOptions(result, entry) {
  if (!entry) {
    return IDLE;
  }

  return result?.entry === entry ? result : LOADING;
}
