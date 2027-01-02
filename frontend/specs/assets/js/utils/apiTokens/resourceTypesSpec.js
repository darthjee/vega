import resourceTypes from '../../../../../assets/js/utils/apiTokens/resourceTypes.js';
import ChannelsClient from '../../../../../assets/js/client/ChannelsClient.js';

describe('resourceTypes', () => {
  const [channel] = resourceTypes;

  it('registers the channel type only', () => {
    expect(resourceTypes.map(({ type, displayName }) => [type, displayName]))
      .toEqual([['channel', 'Channel']]);
  });

  it('loads the ids and names of the personal channels', async () => {
    spyOn(ChannelsClient, 'list').and.resolveTo([
      { id: 1, name: 'deploys', createdAt: '2027-01-01T12:00:00.000Z' },
    ]);

    expect(await channel.loadResources({ kind: 'personal' })).toEqual([{ id: 1, name: 'deploys' }]);
  });

  it('loads nothing when the list resolves nothing', async () => {
    spyOn(ChannelsClient, 'list').and.resolveTo(undefined);

    expect(await channel.loadResources({ kind: 'personal' })).toEqual([]);
  });

  it('loads nothing in an organization, without calling the API', async () => {
    spyOn(ChannelsClient, 'list');

    expect(await channel.loadResources({ kind: 'organization', orgId: 5 })).toEqual([]);
    expect(ChannelsClient.list).not.toHaveBeenCalled();
  });

  it('propagates a failure', async () => {
    spyOn(ChannelsClient, 'list').and.rejectWith(new Error('boom'));

    await expectAsync(channel.loadResources({ kind: 'personal' })).toBeRejectedWithError('boom');
  });
});
