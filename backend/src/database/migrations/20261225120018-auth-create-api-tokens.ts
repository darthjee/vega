import type { MigrationInterface, QueryRunner } from 'typeorm';
import { Table, TableIndex } from 'typeorm';
import { createdAtColumn, idColumn } from './helpers.js';

const TOKENS = 'auth_api_tokens';
const CHECKS: ReadonlyArray<readonly [name: string, expression: string]> = [
  ['chk_auth_api_tokens_exactly_one_owner', '(`user_id` IS NULL) <> (`organization_id` IS NULL)'],
  ['chk_auth_api_tokens_personal_creator', '`user_id` IS NULL OR `user_id` = `created_by_user_id`'],
];

/**
 * Creates the Auth module's `auth_api_tokens` table (see
 * `docs/agents/modules/auth/api-tokens.md`). A token is owned by exactly one of a
 * user or an organization; `user_id`, `organization_id` and `created_by_user_id`
 * are **logical** references, with no physical FK. Two CHECK constraints
 * (enforced by MySQL 8.0.16+) guarantee that exactly one owner is set and that a
 * personal token's creator is its owner. They are added with a raw
 * `ALTER TABLE`: TypeORM's MySQL driver silently ignores `Table#checks`. There
 * is no uniqueness across owner and resource, only on `token_hash`.
 */
export class AuthCreateApiTokens20261225120018 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: TOKENS,
        columns: [
          idColumn(),
          { name: 'token_hash', type: 'varchar', length: '64' },
          { name: 'user_id', type: 'int', isNullable: true },
          { name: 'organization_id', type: 'int', isNullable: true },
          { name: 'created_by_user_id', type: 'int' },
          { name: 'resource_type', type: 'varchar', length: '64' },
          { name: 'resource_id', type: 'int' },
          { name: 'label', type: 'varchar', length: '255' },
          createdAtColumn(),
          { name: 'last_used_at', type: 'datetime', isNullable: true },
          { name: 'revoked_at', type: 'datetime', isNullable: true },
        ],
        indices: [
          new TableIndex({ name: 'idx_auth_api_tokens_token_hash', columnNames: ['token_hash'], isUnique: true }),
          new TableIndex({ name: 'idx_auth_api_tokens_user_id', columnNames: ['user_id'] }),
          new TableIndex({ name: 'idx_auth_api_tokens_organization_id', columnNames: ['organization_id'] }),
        ],
      }),
      true,
    );

    for (const [name, expression] of CHECKS) {
      await queryRunner.query(`ALTER TABLE \`${TOKENS}\` ADD CONSTRAINT \`${name}\` CHECK (${expression})`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(TOKENS, true, true, true);
  }
}
