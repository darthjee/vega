import { type DataSource, IsNull, type Repository } from 'typeorm';
import { columnInfo, indexNames } from './schema-inspection.js';
import { createTestDataSource, resetDatabase, runMigrationsUpTo } from './test-data-source.js';
import { ApiToken } from '../../../src/auth/entities/api-token.entity.js';
import { type OwnerScope, ownerWhere } from '../../../src/core/owner-context.js';

describe('AuthCreateApiTokens20261225120018 (MySQL)', () => {
  let ds: DataSource;
  let repo: Repository<ApiToken>;

  beforeAll(async () => {
    ds = await createTestDataSource();
    repo = ds.getRepository(ApiToken);
  });

  beforeEach(async () => {
    await resetDatabase(ds);
    await runMigrationsUpTo(ds, 'AuthCreateApiTokens20261225120018');
  });

  afterAll(async () => {
    await ds.destroy();
  });

  function insertToken(overrides: Partial<ApiToken> = {}): Promise<ApiToken> {
    return repo.save(
      repo.create({
        tokenHash: 'a'.repeat(64),
        userId: 1,
        organizationId: null,
        createdByUserId: 1,
        resourceType: 'channel',
        resourceId: 7,
        label: 'agent',
        ...overrides,
      }),
    );
  }

  it('accepts a personal token and an organization token created by any member', async () => {
    await expect(insertToken()).resolves.toMatchObject({ id: expect.any(Number) });
    await expect(
      insertToken({ tokenHash: 'b'.repeat(64), userId: null, organizationId: 3, createdByUserId: 2 }),
    ).resolves.toMatchObject({ id: expect.any(Number) });
  });

  it.each([
    ['no owner', { userId: null }, /chk_auth_api_tokens_exactly_one_owner/],
    ['both owners', { organizationId: 3 }, /chk_auth_api_tokens_exactly_one_owner/],
    ['a personal creator other than the owner', { createdByUserId: 2 }, /chk_auth_api_tokens_personal_creator/],
  ])('rejects a token with %s', async (_label, overrides, constraint) => {
    await expect(insertToken(overrides)).rejects.toThrow(constraint);
  });

  it('rejects a duplicate token_hash', async () => {
    await insertToken();

    await expect(insertToken({ resourceId: 8 })).rejects.toThrow(/Duplicate entry/);
  });

  it('keeps two tokens for the same owner and resource, revoked independently', async () => {
    const first = await insertToken();
    const second = await insertToken({ tokenHash: 'b'.repeat(64) });

    await repo.update(first.id, { revokedAt: new Date() });

    expect((await repo.findOneByOrFail({ id: first.id })).revokedAt).toEqual(expect.any(Date));
    expect((await repo.findOneByOrFail({ id: second.id })).revokedAt).toBeNull();
  });

  it.each<[string, OwnerScope, Partial<ApiToken>]>([
    ['user', { kind: 'user', userId: 1 }, { userId: 1, organizationId: null }],
    ['organization', { kind: 'organization', organizationId: 1 }, { userId: null, organizationId: 1 }],
  ])('finds only the %s-owned token through ownerWhere()', async (_label, owner, expected) => {
    await insertToken();
    await insertToken({ tokenHash: 'b'.repeat(64), userId: null, organizationId: 1 });

    const found = await repo.find({ where: ownerWhere(owner) });

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject(expected);
  });

  it('finds an unrevoked token by its hash, with no expiry column', async () => {
    const token = await insertToken();

    const found = await repo.findOneBy({ tokenHash: token.tokenHash, revokedAt: IsNull() });

    expect(found).toMatchObject({ id: token.id, createdAt: expect.any(Date), lastUsedAt: null });
    expect(await repo.findOneBy({ tokenHash: `${'a'.repeat(63)}b` })).toBeNull();
    expect(await columnInfo(ds, 'auth_api_tokens', 'expires_at')).toBeUndefined();
  });

  it('declares the hash and owner indexes', async () => {
    expect(await indexNames(ds, 'auth_api_tokens')).toEqual([
      'idx_auth_api_tokens_organization_id',
      'idx_auth_api_tokens_token_hash',
      'idx_auth_api_tokens_user_id',
      'PRIMARY',
    ]);
  });
});
