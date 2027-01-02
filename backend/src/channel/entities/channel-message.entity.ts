import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A message of a {@link Channel}. Owns table `channel_messages`. `channelId`
 * is a logical reference (no physical FK). A message has no owner columns: it
 * inherits its owner through its channel, and stores no user or token id.
 * `(channel_id, sequence)` is unique and orders every read. Messages are never
 * updated. The author and content are never logged.
 */
@Entity('channel_messages')
@Index('uq_channel_messages_channel_id_sequence', ['channelId', 'sequence'], { unique: true })
export class ChannelMessage {
  @PrimaryGeneratedColumn()
    id!: number;

  @Column({ name: 'channel_id', type: 'int' })
    channelId!: number;

  @Column({ type: 'int' })
    sequence!: number;

  @Column({ type: 'varchar', length: 64, charset: 'utf8mb4' })
    author!: string;

  @Column({ type: 'text', charset: 'utf8mb4' })
    content!: string;

  @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;
}
