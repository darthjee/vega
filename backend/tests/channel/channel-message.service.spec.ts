import { NotFoundException } from '@nestjs/common';
import { MoreThan, type Repository } from 'typeorm';
import { ChannelMessageService } from '../../src/channel/channel-message.service.js';
import type { ChannelService } from '../../src/channel/channel.service.js';
import { ChannelMessage } from '../../src/channel/entities/channel-message.entity.js';
import { Channel } from '../../src/channel/entities/channel.entity.js';
import type { OwnerScope } from '../../src/core/owner-context.js';

const OWNER: OwnerScope = { kind: 'user', userId: 7 };
const DTO = { author: 'agent', content: 'hello' };

describe('ChannelMessageService', () => {
  const channels = { increment: jest.fn(), findOneByOrFail: jest.fn() };
  const messages = {
    find: jest.fn(),
    create: jest.fn((attrs: object) => ({ ...attrs })),
    save: jest.fn(async (entity: object) => ({ id: 1, ...entity })),
    manager: {
      transaction: jest.fn(async (callback: (manager: object) => unknown) =>
        callback({ getRepository: (entity: unknown) => (entity === Channel ? channels : messages) })),
    },
  };
  const channelService = { showChannel: jest.fn() };
  const service = new ChannelMessageService(
    channelService as unknown as ChannelService,
    messages as unknown as Repository<ChannelMessage>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    channelService.showChannel.mockResolvedValue({ id: 4 });
  });

  describe('readMessages', () => {
    it('reads one row past the limit, under the resolved channel', async () => {
      messages.find.mockResolvedValue([{ sequence: 3 }, { sequence: 4 }, { sequence: 5 }]);

      await expect(service.readMessages(OWNER, 4, { after: 2, limit: 2 })).resolves.toEqual({
        messages: [{ sequence: 3 }, { sequence: 4 }],
        nextCursor: 4,
        hasMore: true,
      });
      expect(channelService.showChannel).toHaveBeenCalledWith(OWNER, 4, undefined);
      expect(messages.find).toHaveBeenCalledWith({
        where: { channelId: 4, sequence: MoreThan(2) },
        order: { sequence: 'ASC' },
        take: 3,
      });
    });

    it('reads no message of an inaccessible channel', async () => {
      channelService.showChannel.mockRejectedValue(new NotFoundException());

      await expect(service.readMessages(OWNER, 4, { after: 0, limit: 50 }, 5)).rejects.toThrow(NotFoundException);
      expect(messages.find).not.toHaveBeenCalled();
    });
  });

  describe('postMessage', () => {
    it('increments the channel sequence before inserting with it, in one transaction', async () => {
      channels.findOneByOrFail.mockResolvedValue({ id: 4, lastSequence: 9 });

      await expect(service.postMessage(OWNER, 4, DTO, 4)).resolves.toMatchObject({ sequence: 9, ...DTO });
      expect(messages.manager.transaction).toHaveBeenCalledTimes(1);
      expect(channels.increment).toHaveBeenCalledWith({ id: 4 }, 'lastSequence', 1);
      expect(channels.increment.mock.invocationCallOrder[0])
        .toBeLessThan(messages.save.mock.invocationCallOrder[0]);
      expect(messages.create).toHaveBeenCalledWith({ channelId: 4, sequence: 9, ...DTO });
    });

    it('refuses a session request without any lookup', async () => {
      await expect(service.postMessage(OWNER, 4, DTO)).rejects.toThrow(NotFoundException);
      expect(channelService.showChannel).not.toHaveBeenCalled();
      expect(messages.manager.transaction).not.toHaveBeenCalled();
    });

    it('writes nothing to an inaccessible channel', async () => {
      channelService.showChannel.mockRejectedValue(new NotFoundException());

      await expect(service.postMessage(OWNER, 4, DTO, 5)).rejects.toThrow(NotFoundException);
      expect(messages.manager.transaction).not.toHaveBeenCalled();
    });
  });
});
