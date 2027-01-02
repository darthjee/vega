import { NotFoundException } from '@nestjs/common';
import { IsNull, type Repository } from 'typeorm';
import { ChannelService } from '../../src/channel/channel.service.js';
import type { Channel } from '../../src/channel/entities/channel.entity.js';
import type { OwnerScope } from '../../src/core/owner-context.js';

const PERSONAL: OwnerScope = { kind: 'user', userId: 7 };
const ORGANIZATION: OwnerScope = { kind: 'organization', organizationId: 3 };
const PERSONAL_WHERE = { userId: 7, organizationId: IsNull() };

function channel(id: number): Channel {
  return { id, name: 'Old', userId: 7, organizationId: null, lastSequence: 5, createdAt: new Date() };
}

describe('ChannelService', () => {
  const repo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((attrs: object) => ({ ...attrs })),
    save: jest.fn(async (entity: object) => ({ id: 1, ...entity })),
    update: jest.fn(),
  };
  const service = new ChannelService(repo as unknown as Repository<Channel>);

  beforeEach(() => jest.clearAllMocks());

  describe('listChannels', () => {
    it('lists the owner\'s channels ordered by id', async () => {
      repo.find.mockResolvedValue([channel(1)]);

      await expect(service.listChannels(PERSONAL)).resolves.toHaveLength(1);
      expect(repo.find).toHaveBeenCalledWith({ where: PERSONAL_WHERE, order: { id: 'ASC' } });
    });
  });

  describe('createChannel', () => {
    it.each([
      ['a user', PERSONAL, { userId: 7, organizationId: null }],
      ['an organization', ORGANIZATION, { userId: null, organizationId: 3 }],
    ])('takes the owner of %s from the context, with no message yet', async (_label, owner, columns) => {
      await service.createChannel(owner, 'deploys');

      expect(repo.create).toHaveBeenCalledWith({ name: 'deploys', lastSequence: 0, ...columns });
    });
  });

  describe('showChannel', () => {
    it.each([
      ['a session', undefined],
      ['a token of that channel', 4],
    ])('looks the channel up under the owner for %s', async (_label, tokenResourceId) => {
      repo.findOne.mockResolvedValue(channel(4));

      await expect(service.showChannel(PERSONAL, 4, tokenResourceId)).resolves.toHaveProperty('id', 4);
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 4, ...PERSONAL_WHERE } });
    });

    it('answers 404 without any lookup for a token of another channel', async () => {
      await expect(service.showChannel(PERSONAL, 4, 5)).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.findOne).not.toHaveBeenCalled();
    });

    it('answers 404 for a token whose channel the owner does not have', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.showChannel(PERSONAL, 4, 4)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('renameChannel', () => {
    it('writes only the name of the owner-scoped channel', async () => {
      repo.findOne.mockResolvedValue(channel(4));

      await expect(service.renameChannel(PERSONAL, 4, 'New')).resolves.toMatchObject({ id: 4, name: 'New' });
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 4, ...PERSONAL_WHERE } });
      expect(repo.update).toHaveBeenCalledWith({ id: 4 }, { name: 'New' });
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('answers 404 for a miss, writing nothing', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.renameChannel(PERSONAL, 4, 'New')).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.update).not.toHaveBeenCalled();
    });
  });
});
