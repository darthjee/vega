import ApiClient from './ApiClient.js';
import pickDefined from './pickDefined.js';

/**
 * HTTP client for the chat channels of the logged-in user.
 *
 * @description Channels are personal only, so no method takes an owner context. Every method may
 * resolve `undefined` when the session turned out to be expired (see {@link ApiClient}). There is
 * no method to post a message: only tokens post.
 */
const ChannelsClient = {
  /**
   * List the user's channels.
   *
   * @returns {Promise<Array<object>|undefined>} The channels, ordered by id.
   */
  async list() {
    return ApiClient.getJson('/channels.json');
  },

  /**
   * Create a channel.
   *
   * @param {string} name - The channel name.
   * @returns {Promise<object|undefined>} The created channel.
   */
  async create(name) {
    return ApiClient.postJson('/channels.json', { name });
  },

  /**
   * Fetch one channel.
   *
   * @param {number|string} id - The channel id.
   * @returns {Promise<object|undefined>} The channel, with its `lastSequence`.
   */
  async show(id) {
    return ApiClient.getJson(`/channels/${id}.json`);
  },

  /**
   * Rename a channel.
   *
   * @param {number|string} id - The channel id.
   * @param {string} name - The new channel name.
   * @returns {Promise<object|undefined>} The updated channel.
   */
  async rename(id, name) {
    return ApiClient.patchJson(`/channels/${id}.json`, { name });
  },

  /**
   * Read one page of a channel's messages.
   *
   * @param {number|string} id - The channel id.
   * @param {{after: (number|undefined), limit: (number|undefined)}} [page] - The page bounds; only
   *   these two parameters are sent, and only when defined (the backend rejects any other).
   * @returns {Promise<{messages: Array<object>, nextCursor: number, hasMore: boolean}|
   *   undefined>} The messages after the cursor, in ascending sequence.
   */
  async listMessages(id, { after, limit } = {}) {
    const query = new URLSearchParams(pickDefined({ after, limit })).toString();
    const suffix = query === '' ? '' : `?${query}`;

    return ApiClient.getJson(`/channels/${id}/messages.json${suffix}`);
  },
};

export default ChannelsClient;
