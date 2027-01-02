import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { type OwnerScope, ownerWhere } from '../core/owner-context.js';
import { ownerNotFound } from '../core/parse-id.js';
import { Channel } from './entities/channel.entity.js';

/**
 * Chat channels. Every method takes the request's owner and scopes each lookup
 * to it through `ownerWhere(owner)`, so any miss (unknown or foreign channel,
 * or a token scoped to another one) is the uniform owner-scoped 404. The owner
 * of a new channel comes only from the owner scope, never from input. Roles are
 * not checked here (`@MinOrgRole` already did). Channel names are never logged.
 */
@Injectable()
export class ChannelService {
  private readonly channelRepository: Repository<Channel>;

  /**
   * @param {Repository<Channel>} channelRepository - The channel repository.
   */
  constructor(@InjectRepository(Channel) channelRepository: Repository<Channel>) {
    this.channelRepository = channelRepository;
  }

  /**
   * Lists the owner's channels, ordered by id.
   * @param {OwnerScope} owner - The data owner.
   * @returns {Promise<Channel[]>} The owner's channels.
   */
  async listChannels(owner: OwnerScope): Promise<Channel[]> {
    return this.channelRepository.find({ where: ownerWhere(owner), order: { id: 'ASC' } });
  }

  /**
   * Creates a channel with no messages, owned by the given owner.
   * @param {OwnerScope} owner - The data owner (the only source of the channel's owner columns).
   * @param {string} name - The validated, trimmed name.
   * @returns {Promise<Channel>} The new channel.
   */
  async createChannel(owner: OwnerScope, name: string): Promise<Channel> {
    const ownerColumns =
      owner.kind === 'user'
        ? { userId: owner.userId, organizationId: null }
        : { userId: null, organizationId: owner.organizationId };

    return this.channelRepository.save(this.channelRepository.create({ name, lastSequence: 0, ...ownerColumns }));
  }

  /**
   * Shows one of the owner's channels. A request authenticated by an API token
   * must also be scoped to that very channel.
   * @param {OwnerScope} owner - The data owner.
   * @param {number} id - The channel id.
   * @param {number} [tokenResourceId] - The channel id the request's API token is scoped to;
   *   `undefined` on a session request.
   * @returns {Promise<Channel>} The channel.
   * @throws {NotFoundException} The uniform 404 when the token is scoped to another channel or
   *   the owner has no such channel.
   */
  async showChannel(owner: OwnerScope, id: number, tokenResourceId?: number): Promise<Channel> {
    if (tokenResourceId !== undefined && tokenResourceId !== id) {
      throw ownerNotFound();
    }

    return this.#findChannel(owner, id);
  }

  /**
   * Renames one of the owner's channels.
   * @param {OwnerScope} owner - The data owner.
   * @param {number} id - The channel id.
   * @param {string} name - The validated, trimmed name.
   * @returns {Promise<Channel>} The renamed channel.
   * @throws {NotFoundException} The uniform 404 when the owner has no such channel.
   */
  async renameChannel(owner: OwnerScope, id: number, name: string): Promise<Channel> {
    const channel = await this.#findChannel(owner, id);

    // Only the name is written: saving the loaded entity could overwrite `last_sequence`.
    await this.channelRepository.update({ id: channel.id }, { name });

    return Object.assign(channel, { name });
  }

  async #findChannel(owner: OwnerScope, id: number): Promise<Channel> {
    const channel = await this.channelRepository.findOne({ where: { id, ...ownerWhere(owner) } });

    if (!channel) {
      throw ownerNotFound();
    }

    return channel;
  }
}
