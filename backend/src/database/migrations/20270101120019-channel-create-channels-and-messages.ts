import type { MigrationInterface, QueryRunner } from 'typeorm';
import { Table, TableIndex } from 'typeorm';
import { createdAtColumn, idColumn } from './helpers.js';

const CHANNELS = 'channels';
const MESSAGES = 'channel_messages';
const OWNER_CHECK = 'chk_channels_exactly_one_owner';
const OWNER_CHECK_EXPRESSION = '(`user_id` IS NULL) <> (`organization_id` IS NULL)';

/**
 * Creates the Channel module's `channels` and `channel_messages` tables.
 * `channels` is an owner root: `user_id` and `organization_id` are **logical**
 * references to `auth` tables, indexed, and the `chk_channels_exactly_one_owner`
 * CHECK guarantees exactly one of them is set. The CHECK is added with a raw
 * `ALTER TABLE`, since TypeORM's MySQL driver silently ignores `Table#checks`.
 * `channel_messages.channel_id` is a logical reference too (no FK), and
 * `(channel_id, sequence)` is unique. User text is stored as `utf8mb4`.
 */
export class ChannelCreateChannelsAndMessages20270101120019 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: CHANNELS,
        columns: [
          idColumn(),
          { name: 'user_id', type: 'int', isNullable: true },
          { name: 'organization_id', type: 'int', isNullable: true },
          { name: 'name', type: 'varchar', length: '100', charset: 'utf8mb4' },
          { name: 'last_sequence', type: 'int', default: 0 },
          createdAtColumn(),
        ],
        indices: [
          new TableIndex({ name: 'idx_channels_user_id', columnNames: ['user_id'] }),
          new TableIndex({ name: 'idx_channels_organization_id', columnNames: ['organization_id'] }),
        ],
      }),
      true,
    );
    await queryRunner.query(
      `ALTER TABLE \`${CHANNELS}\` ADD CONSTRAINT \`${OWNER_CHECK}\` CHECK (${OWNER_CHECK_EXPRESSION})`,
    );

    await queryRunner.createTable(
      new Table({
        name: MESSAGES,
        columns: [
          idColumn(),
          { name: 'channel_id', type: 'int' },
          { name: 'sequence', type: 'int' },
          { name: 'author', type: 'varchar', length: '64', charset: 'utf8mb4' },
          { name: 'content', type: 'text', charset: 'utf8mb4' },
          createdAtColumn(),
        ],
        indices: [
          new TableIndex({
            name: 'uq_channel_messages_channel_id_sequence',
            columnNames: ['channel_id', 'sequence'],
            isUnique: true,
          }),
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(MESSAGES, true, true, true);
    await queryRunner.dropTable(CHANNELS, true, true, true);
  }
}
