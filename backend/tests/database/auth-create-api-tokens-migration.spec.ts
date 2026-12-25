import type { Table } from 'typeorm';
import { asQueryRunner, fakeQueryRunner } from './fake-query-runner.js';
import { AuthCreateApiTokens20261225120018 } from '../../src/database/migrations/20261225120018-auth-create-api-tokens.js';

describe('AuthCreateApiTokens20261225120018', () => {
  const migration = new AuthCreateApiTokens20261225120018();

  async function createdTable(): Promise<Table> {
    const runner = fakeQueryRunner();
    await migration.up(asQueryRunner(runner));
    return (runner.createTable.mock.calls as Array<[Table, boolean]>)[0][0];
  }

  describe('up', () => {
    it('creates auth_api_tokens only if it does not exist, then adds the CHECKs', async () => {
      const runner = fakeQueryRunner();

      await migration.up(asQueryRunner(runner));

      expect(runner.calls).toEqual(['createTable', 'query', 'query']);
      expect(runner.createTable).toHaveBeenCalledWith(expect.objectContaining({ name: 'auth_api_tokens' }), true);
    });

    it('declares the columns, sizes, nullability and default', async () => {
      const table = await createdTable();

      expect(table.columns.map((c) => [c.name, c.type, c.length, c.isNullable])).toEqual([
        ['id', 'int', '', false],
        ['token_hash', 'varchar', '64', false],
        ['user_id', 'int', '', true],
        ['organization_id', 'int', '', true],
        ['created_by_user_id', 'int', '', false],
        ['resource_type', 'varchar', '64', false],
        ['resource_id', 'int', '', false],
        ['label', 'varchar', '255', false],
        ['created_at', 'datetime', '', false],
        ['last_used_at', 'datetime', '', true],
        ['revoked_at', 'datetime', '', true],
      ]);
      expect(table.columns[0].isPrimary).toBe(true);
      expect(table.findColumnByName('created_at')?.default).toBe('CURRENT_TIMESTAMP');
    });

    it('indexes the hash uniquely and both owner columns, and declares no FK', async () => {
      const table = await createdTable();

      expect(table.indices.map((i) => [i.name, i.columnNames, i.isUnique])).toEqual([
        ['idx_auth_api_tokens_token_hash', ['token_hash'], true],
        ['idx_auth_api_tokens_user_id', ['user_id'], false],
        ['idx_auth_api_tokens_organization_id', ['organization_id'], false],
      ]);
      expect(table.foreignKeys).toEqual([]);
    });

    it('adds the exactly-one-owner and personal-creator CHECKs', async () => {
      const runner = fakeQueryRunner();

      await migration.up(asQueryRunner(runner));

      expect(runner.query.mock.calls).toEqual([
        [
          'ALTER TABLE `auth_api_tokens` ADD CONSTRAINT `chk_auth_api_tokens_exactly_one_owner` ' +
          'CHECK ((`user_id` IS NULL) <> (`organization_id` IS NULL))',
        ],
        [
          'ALTER TABLE `auth_api_tokens` ADD CONSTRAINT `chk_auth_api_tokens_personal_creator` ' +
          'CHECK (`user_id` IS NULL OR `user_id` = `created_by_user_id`)',
        ],
      ]);
    });
  });

  describe('down', () => {
    it('drops auth_api_tokens', async () => {
      const runner = fakeQueryRunner();

      await migration.down(asQueryRunner(runner));

      expect(runner.calls).toEqual(['dropTable']);
      expect(runner.dropTable).toHaveBeenCalledWith('auth_api_tokens', true, true, true);
    });
  });
});
