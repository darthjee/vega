import ChannelsClient from '../../../../assets/js/client/ChannelsClient.js';
import ApiClient from '../../../../assets/js/client/ApiClient.js';

describe('ChannelsClient', () => {
  beforeEach(() => {
    spyOn(ApiClient, 'getJson').and.resolveTo({ id: 7 });
    spyOn(ApiClient, 'postJson').and.resolveTo({ id: 7 });
    spyOn(ApiClient, 'patchJson').and.resolveTo({ id: 7 });
  });

  it('lists the channels', async () => {
    await ChannelsClient.list();

    expect(ApiClient.getJson).toHaveBeenCalledWith('/channels.json');
  });

  it('creates a channel', async () => {
    expect(await ChannelsClient.create('deploys')).toEqual({ id: 7 });
    expect(ApiClient.postJson).toHaveBeenCalledWith('/channels.json', { name: 'deploys' });
  });

  it('shows a channel', async () => {
    await ChannelsClient.show(7);

    expect(ApiClient.getJson).toHaveBeenCalledWith('/channels/7.json');
  });

  it('renames a channel', async () => {
    await ChannelsClient.rename(7, 'ops');

    expect(ApiClient.patchJson).toHaveBeenCalledWith('/channels/7.json', { name: 'ops' });
  });

  it('reads messages with only after and limit, keeping a zero cursor', async () => {
    await ChannelsClient.listMessages(7, { after: 0, limit: 50, other: 1 });

    expect(ApiClient.getJson).toHaveBeenCalledWith('/channels/7/messages.json?after=0&limit=50');
  });

  it('omits undefined parameters', async () => {
    await ChannelsClient.listMessages(7);

    expect(ApiClient.getJson).toHaveBeenCalledWith('/channels/7/messages.json');
  });
});
