import { serializeChannel, serializeChannelDetail } from '../../src/channel/channel-response.js';
import type { Channel } from '../../src/channel/entities/channel.entity.js';

const createdAt = new Date('2027-01-01T12:00:00.000Z');
const channel: Channel = { id: 7, userId: 3, organizationId: null, name: 'deploys', lastSequence: 42, createdAt };

describe('channel serializers', () => {
  it('serializes a channel with exactly its public fields', () => {
    expect(serializeChannel(channel)).toStrictEqual({ id: 7, name: 'deploys', createdAt });
  });

  it('adds lastSequence to the detail', () => {
    expect(serializeChannelDetail(channel)).toStrictEqual({ id: 7, name: 'deploys', createdAt, lastSequence: 42 });
  });
});
