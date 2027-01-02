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
