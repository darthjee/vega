import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * An API token granting access to a single resource (see
 * `docs/agents/modules/auth/api-tokens.md`). Owns table `auth_api_tokens`.
 *
 * It does not extend `HashedTokenBase`: a token is owned by exactly one of a
 * user or an organization and never expires. `userId`, `organizationId` and
 * `createdByUserId` are logical references (no physical FK, no relation). CHECK
 * constraints enforce that exactly one owner is set, and that a personal token's
 * creator is its owner.
 *
 * Only the SHA-256 hash of the token is persisted. A token is valid until
 * `revokedAt` is set; revoked rows are kept.
 */
@Entity('auth_api_tokens')
export class ApiToken {
  @PrimaryGeneratedColumn()
    id!: number;

  @Index('idx_auth_api_tokens_token_hash', { unique: true })
  @Column({ name: 'token_hash', type: 'varchar', length: 64 })
    tokenHash!: string;

  @Index('idx_auth_api_tokens_user_id')
  @Column({ name: 'user_id', type: 'int', nullable: true })
    userId!: number | null;

  @Index('idx_auth_api_tokens_organization_id')
  @Column({ name: 'organization_id', type: 'int', nullable: true })
    organizationId!: number | null;

  @Column({ name: 'created_by_user_id', type: 'int' })
    createdByUserId!: number;

  @Column({ name: 'resource_type', type: 'varchar', length: 64 })
    resourceType!: string;

  @Column({ name: 'resource_id', type: 'int' })
    resourceId!: number;

  @Column({ type: 'varchar', length: 255 })
    label!: string;

  @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

  @Column({ name: 'last_used_at', type: 'datetime', nullable: true })
    lastUsedAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'datetime', nullable: true })
    revokedAt!: Date | null;
}
