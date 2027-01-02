import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { ChannelService } from './channel.service.js';
import type { CreateMessageDto } from './dto/create-message.dto.js';
import type { MessageQueryDto } from './dto/message-query.dto.js';
import { ChannelMessage } from './entities/channel-message.entity.js';
import { Channel } from './entities/channel.entity.js';
import type { OwnerScope } from '../core/owner-context.js';
import { ownerNotFound } from '../core/parse-id.js';

/** One bounded page of a channel's messages. */
export interface MessagePage {
  messages: ChannelMessage[];
  nextCursor: number;
  hasMore: boolean;
}

/**
 * Channel messages. A message has no owner of its own, so every lookup and insert happens under a
 * channel first resolved through `ChannelService#showChannel` (token `resourceId` check, then the
 * owner scope): any miss is the uniform owner-scoped 404. Authors and contents are never logged.
 */
@Injectable()
export class ChannelMessageService {
  private readonly channelService: ChannelService;
  private readonly messageRepository: Repository<ChannelMessage>;

  /**
   * @param {ChannelService} channelService - Resolves the channel for the request's owner.
   * @param {Repository<ChannelMessage>} messageRepository - The message repository.
   */
  constructor(
    channelService: ChannelService,
      @InjectRepository(ChannelMessage) messageRepository: Repository<ChannelMessage>,
  ) {
    this.channelService = channelService;
    this.messageRepository = messageRepository;
  }

  /**
   * Reads the messages after a cursor, in ascending sequence.
   * @param {OwnerScope} owner - The data owner.
   * @param {number} channelId - The channel id.
   * @param {MessageQueryDto} query - The validated `after` cursor and `limit`.
   * @param {number} [tokenResourceId] - The channel id the request's API token is scoped to;
   *   `undefined` on a session request.
   * @returns {Promise<MessagePage>} At most `limit` messages, the next cursor (`after` on an empty
   *   page) and whether more messages existed.
   * @throws {NotFoundException} The uniform 404 when the channel is not accessible.
   */
  async readMessages(
    owner: OwnerScope,
    channelId: number,
    { after, limit }: MessageQueryDto,
    tokenResourceId?: number,
  ): Promise<MessagePage> {
    const channel = await this.channelService.showChannel(owner, channelId, tokenResourceId);
    // One extra row tells whether there is a further page.
    const rows = await this.messageRepository.find({
      where: { channelId: channel.id, sequence: MoreThan(after) },
      order: { sequence: 'ASC' },
      take: limit + 1,
    });
    const messages = rows.slice(0, limit);

    return { messages, nextCursor: messages.at(-1)?.sequence ?? after, hasMore: rows.length > limit };
  }

  /**
   * Posts a message. Only a request authenticated by a token of the channel may post.
   * @param {OwnerScope} owner - The data owner.
   * @param {number} channelId - The channel id.
   * @param {CreateMessageDto} dto - The validated author and content.
   * @param {number} [tokenResourceId] - The channel id the request's API token is scoped to;
   *   `undefined` on a session request, which cannot post.
   * @returns {Promise<ChannelMessage>} The stored message.
   * @throws {NotFoundException} The uniform 404 on a session request or when the channel is not
   *   accessible.
   */
  async postMessage(
    owner: OwnerScope,
    channelId: number,
    dto: CreateMessageDto,
    tokenResourceId?: number,
  ): Promise<ChannelMessage> {
    if (tokenResourceId === undefined) {
      throw ownerNotFound();
    }

    const channel = await this.channelService.showChannel(owner, channelId, tokenResourceId);

    return this.#append(channel.id, dto);
  }

  // The increment locks the channel row until commit, so posts to one channel are serialized and a
  // sequence becomes visible only after every lower one. A rollback also undoes the increment.
  async #append(channelId: number, { author, content }: CreateMessageDto): Promise<ChannelMessage> {
    return this.messageRepository.manager.transaction(async (manager) => {
      const channels = manager.getRepository(Channel);
      const messages = manager.getRepository(ChannelMessage);

      await channels.increment({ id: channelId }, 'lastSequence', 1);
      const { lastSequence } = await channels.findOneByOrFail({ id: channelId });

      return messages.save(messages.create({ channelId, sequence: lastSequence, author, content }));
    });
  }
}
