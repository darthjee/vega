import ApiClient from './ApiClient.js';
import { contextPath } from '../utils/context/ownerContext.js';

/**
 * HTTP client for the API tokens of an owner.
 *
 * @description Every method takes the active owner context, so the same call hits
 * `/api-tokens...` (Personal) or `/orgs/<id>/api-tokens...` (organization). Every method may
 * resolve `undefined` when the session turned out to be expired (see {@link ApiClient}).
 */
const ApiTokensClient = {
  /**
   * List the live tokens of the context's owner.
   *
   * @param {object} context - The active owner context.
   * @returns {Promise<Array<object>|undefined>} The tokens' metadata, ordered by id.
   */
  async list(context) {
    return ApiClient.getJson(contextPath(context, '/api-tokens.json'));
  },

  /**
   * Create a token.
   *
   * @param {object} context - The active owner context.
   * @param {object} fields - The token fields; no other field is sent.
   * @param {string} fields.label - The token label.
   * @param {string} fields.resourceType - The type of the scoped resource.
   * @param {number} fields.resourceId - The id of the scoped resource.
   * @returns {Promise<object|undefined>} The created token, including the raw `token` secret.
   */
  async create(context, { label, resourceType, resourceId }) {
    const body = { label, resourceType, resourceId };

    return ApiClient.postJson(contextPath(context, '/api-tokens.json'), body);
  },

  /**
   * Revoke a token.
   *
   * @param {object} context - The active owner context.
   * @param {number|string} id - The token id.
   * @returns {Promise<object|undefined>} `{}` on the backend's `204`.
   */
  async revoke(context, id) {
    return ApiClient.deleteJson(contextPath(context, `/api-tokens/${id}.json`));
  },
};

export default ApiTokensClient;
