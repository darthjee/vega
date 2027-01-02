import ChannelsClient from '../../client/ChannelsClient.js';

/**
 * Load the channels a token can be scoped to.
 *
 * @param {object} context - The active owner context.
 * @returns {Promise<Array<{id: number, name: string}>>} The personal channels; `[]` in an
 *   organization context (which owns none) or when the session turned out to be expired.
 */
async function loadChannels(context) {
  if (context.kind === 'organization') {
    return [];
  }

  const channels = await ChannelsClient.list();

  return (channels ?? []).map(({ id, name }) => ({ id, name }));
}

/**
 * Registry of the resource types an API token can be scoped to.
 *
 * @description Each consuming module adds one entry:
 * `{ type: string, displayName: string, loadResources(context): Promise<Array<{id: number,
 * name: string}>> }`, where `type` is the token's `resourceType` and `loadResources` resolves
 * the resources of the given owner context.
 */
const resourceTypes = [
  { type: 'channel', displayName: 'Channel', loadResources: loadChannels },
];

export default resourceTypes;
