import type { ChannelMessage } from './entities/channel-message.entity.js';
import type { Channel } from './entities/channel.entity.js';

/** The public view of a channel. Never carries `user_id`/`organization_id`. */
export interface ChannelResponse {
  id: number;
  name: string;
  createdAt: Date;
}

/** The public view of one channel, with the sequence of its newest message. */
export interface ChannelDetailResponse extends ChannelResponse {
  lastSequence: number;
}

/**
 * Serializes a channel into its public view (an allowlist: entities are never returned).
 * @param {Channel} channel - The channel to serialize.
 * @returns {ChannelResponse} Exactly `{ id, name, createdAt }`.
 */
export function serializeChannel(channel: Channel): ChannelResponse {
  return { id: channel.id, name: channel.name, createdAt: channel.createdAt };
}

/**
 * Serializes a channel for the show route.
 * @param {Channel} channel - The channel to serialize.
 * @returns {ChannelDetailResponse} Exactly `{ id, name, createdAt, lastSequence }`.
 */
export function serializeChannelDetail(channel: Channel): ChannelDetailResponse {
  return { ...serializeChannel(channel), lastSequence: channel.lastSequence };
}

/** The public view of a message. Never carries the internal `id`/`channelId`. */
export interface ChannelMessageResponse {
  sequence: number;
  author: string;
  content: string;
  createdAt: Date;
}

/** One bounded page of messages, with the cursor to read the next one from. */
export interface MessagePageResponse {
  messages: ChannelMessageResponse[];
  nextCursor: number;
  hasMore: boolean;
}

/**
 * Serializes a message into its public view (an allowlist).
 * @param {ChannelMessage} message - The message to serialize.
 * @returns {ChannelMessageResponse} Exactly `{ sequence, author, content, createdAt }`.
 */
export function serializeMessage(message: ChannelMessage): ChannelMessageResponse {
  const { sequence, author, content, createdAt } = message;

  return { sequence, author, content, createdAt };
}
