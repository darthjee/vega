import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChannelMessageService } from './channel-message.service.js';
import { ChannelController } from './channel.controller.js';
import { ChannelService } from './channel.service.js';
import { ChannelMessage } from './entities/channel-message.entity.js';
import { Channel } from './entities/channel.entity.js';

/**
 * The Channel module: chat channels and their messages. Owns the `channels`
 * and `channel_messages` tables and does not import `auth/` — the owner comes
 * from Core's `OwnerContext`, and API tokens are checked by Core's guard.
 */
@Module({
  imports: [TypeOrmModule.forFeature([Channel, ChannelMessage])],
  controllers: [ChannelController],
  providers: [ChannelService, ChannelMessageService],
})
export class ChannelModule {}
