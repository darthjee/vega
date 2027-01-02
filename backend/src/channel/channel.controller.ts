import { Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
  type ChannelDetailResponse,
  type ChannelResponse,
  serializeChannel,
  serializeChannelDetail,
} from './channel-response.js';
import { ChannelService } from './channel.service.js';
import { ChannelNameDto } from './dto/channel-name.dto.js';
import { AllowApiToken } from '../core/allow-api-token.decorator.js';
import { CacheClass } from '../core/cache-class.js';
import { InvalidatesOwner } from '../core/cache-invalidation.decorator.js';
import { CachePolicy } from '../core/cache-policy.decorator.js';
import { CurrentApiToken } from '../core/current-api-token.decorator.js';
import { CurrentOwner } from '../core/current-owner.decorator.js';
import { MinOrgRole } from '../core/min-org-role.decorator.js';
import { OrgRole } from '../core/org-role.js';
import type { OwnerContext } from '../core/owner-context.js';
import { OwnerScoped } from '../core/owner-scoped.decorator.js';
import { parseId } from '../core/parse-id.js';
import type { RequestApiToken } from '../core/request-api-token.js';
import { StrictBody } from '../core/strict-validation.pipe.js';

/**
 * Channel routes, mounted on the personal path only: the controller declares
 * what `@OwnerScopedCollection('channels')` bundles (owner scope, user-scoped
 * cache class, writes invalidating the owner's `/channels`) without its
 * `orgs/:orgId` mount. Only the show route accepts a `channel` API token. Thin:
 * each handler calls one `ChannelService` method and serializes the result
 * through an allowlist serializer. An invalid body answers 400 before any
 * lookup; a malformed, unknown or inaccessible `:id` answers the uniform 404.
 * Channel names are never logged.
 */
@Controller()
@OwnerScoped()
@CachePolicy(CacheClass.UserScoped)
@InvalidatesOwner('channels')
export class ChannelController {
  private readonly channelService: ChannelService;

  /**
   * @param {ChannelService} channelService - Chat channels.
   */
  constructor(channelService: ChannelService) {
    this.channelService = channelService;
  }

  /**
   * `GET /channels.json`. Lists the owner's channels.
   * @param {OwnerContext} owner - The request's owner.
   * @returns {Promise<ChannelResponse[]>} The channels, ordered by id.
   */
  @Get('channels.json')
  async index(@CurrentOwner() owner: OwnerContext): Promise<ChannelResponse[]> {
    return (await this.channelService.listChannels(owner)).map(serializeChannel);
  }

  /**
   * `POST /channels.json`. Creates a channel.
   * @param {OwnerContext} owner - The request's owner.
   * @param {ChannelNameDto} dto - The channel's name (only field accepted).
   * @returns {Promise<ChannelResponse>} The created channel.
   */
  @Post('channels.json')
  @MinOrgRole(OrgRole.ADMIN)
  async create(@CurrentOwner() owner: OwnerContext, @StrictBody() dto: ChannelNameDto): Promise<ChannelResponse> {
    return serializeChannel(await this.channelService.createChannel(owner, dto.name));
  }

  /**
   * `GET /channels/:id.json`. Shows a channel, to its owner's session or to a token of that channel.
   * @param {OwnerContext} owner - The request's owner (the token's owner on a Bearer request).
   * @param {string} rawId - The raw `:id` route parameter.
   * @param {RequestApiToken} [apiToken] - The token's scope, `undefined` on a session request.
   * @returns {Promise<ChannelDetailResponse>} The channel and its last sequence.
   */
  @Get('channels/:id.json')
  @AllowApiToken('channel')
  @CachePolicy(CacheClass.Never)
  async show(
    @CurrentOwner() owner: OwnerContext,
      @Param('id') rawId: string,
      @CurrentApiToken() apiToken?: RequestApiToken,
  ): Promise<ChannelDetailResponse> {
    const channel = await this.channelService.showChannel(owner, parseId(rawId), apiToken?.resourceId);

    return serializeChannelDetail(channel);
  }

  /**
   * `PATCH /channels/:id.json`. Renames a channel.
   * @param {OwnerContext} owner - The request's owner.
   * @param {string} rawId - The raw `:id` route parameter.
   * @param {ChannelNameDto} dto - The new name (only field accepted).
   * @returns {Promise<ChannelResponse>} The renamed channel.
   */
  @Patch('channels/:id.json')
  @MinOrgRole(OrgRole.ADMIN)
  async rename(
    @CurrentOwner() owner: OwnerContext,
      @Param('id') rawId: string,
      @StrictBody() dto: ChannelNameDto,
  ): Promise<ChannelResponse> {
    return serializeChannel(await this.channelService.renameChannel(owner, parseId(rawId), dto.name));
  }
}
