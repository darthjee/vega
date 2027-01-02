import Router from '../../../../../utils/routing/Router.js';
import { parseOrgId } from '../../../../../utils/context/ownerContext.js';

/**
 * Read the current browser location hash, SSR/spec-safe.
 *
 * @returns {string} The current `window.location.hash`, or `''` without a `window`.
 */
function currentHash() {
  return typeof window === 'undefined' ? '' : window.location.hash;
}

/**
 * Extract the channel id from a `#/channels/:id` hash.
 *
 * @description The id follows the backend's strict integer rule (`^[1-9][0-9]*$`, at most
 * 2147483647), so a malformed id is never sent to the API.
 * @param {string} [hash] - The raw hash; defaults to the current location hash.
 * @returns {number|null} The channel id, or `null` when absent or malformed.
 */
export default function channelIdFrom(hash = currentHash()) {
  return parseOrgId(Router.extractParams('/channels/:id', hash).id);
}
