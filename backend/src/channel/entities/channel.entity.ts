import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A chat channel. Owns table `channels`. It is an owner root: `userId` and
 * `organizationId` are logical references to `auth` (no physical FK, no
 * relation) and a CHECK constraint enforces that exactly one is set. In this
 * release the owner is always a user. The owner is only ever set from the
 * request, never from a body. `lastSequence` is the sequence of the newest
 * message. The name is user input and is never logged.
 */
@Entity('channels')
export class Channel {
  @PrimaryGeneratedColumn()
    id!: number;

  @Index('idx_channels_user_id')
  @Column({ name: 'user_id', type: 'int', nullable: true })
    userId!: number | null;

  @Index('idx_channels_organization_id')
  @Column({ name: 'organization_id', type: 'int', nullable: true })
    organizationId!: number | null;

  @Column({ type: 'varchar', length: 100, charset: 'utf8mb4' })
    name!: string;

  @Column({ name: 'last_sequence', type: 'int', default: 0 })
    lastSequence!: number;

  @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;
}
