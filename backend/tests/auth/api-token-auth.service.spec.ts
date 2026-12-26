import type { Repository } from 'typeorm';
import { createInMemoryRepo } from './support/in-memory-repo.js';
import { ApiTokenAuthService } from '../../src/auth/api-token-auth.service.js';
import type { ApiToken } from '../../src/auth/entities/api-token.entity.js';
import { type User, UserStatus } from '../../src/auth/entities/user.entity.js';
import { hashToken } from '../../src/core/token-hash.js';

const SECRET = 'vga_secret';

describe('ApiTokenAuthService', () => {
  let tokens: ReturnType<typeof createInMemoryRepo<ApiToken>>;
  let users: ReturnType<typeof createInMemoryRepo<User>>;
  let service: ApiTokenAuthService;
  let creator: User;

  const seedToken = (attrs: Partial<ApiToken> = {}): Promise<ApiToken> =>
    tokens.save({
      tokenHash: hashToken(SECRET),
      userId: creator.id,
      organizationId: null,
      createdByUserId: creator.id,
      resourceType: 'channel',
      resourceId: 7,
      lastUsedAt: null,
      revokedAt: null,
      ...attrs,
    } as ApiToken);

  beforeEach(async () => {
    tokens = createInMemoryRepo<ApiToken>();
    users = createInMemoryRepo<User>();
    service = new ApiTokenAuthService(
      tokens as unknown as Repository<ApiToken>,
      users as unknown as Repository<User>,
    );
    creator = await users.save({ username: 'agent', isAdmin: true, status: UserStatus.APPROVED } as User);
  });

  it('resolves a personal token, never reporting the admin flag', async () => {
    const { id } = await seedToken();

    expect(await service.authenticate(SECRET)).toStrictEqual({
      tokenId: id,
      owner: { kind: 'user', userId: creator.id },
      resourceType: 'channel',
      resourceId: 7,
      user: { id: creator.id, username: 'agent' },
    });
  });

  it('resolves an organization token to the organization and its creator', async () => {
    await seedToken({ userId: null, organizationId: 3 });

    expect(await service.authenticate(SECRET)).toMatchObject({
      owner: { kind: 'organization', organizationId: 3 },
      user: { id: creator.id },
    });
  });

  it('keeps accepting a token however old it is', async () => {
    await seedToken({ createdAt: new Date(0), lastUsedAt: new Date(0) });

    expect(await service.authenticate(SECRET)).not.toBeNull();
  });

  it('passes only the hash to the repository', async () => {
    const findOne = jest.spyOn(tokens, 'findOne');

    await service.authenticate(SECRET);

    expect(JSON.stringify(findOne.mock.calls)).not.toContain(SECRET);
  });

  it.each(['vga_secreT', '', 'vga_unknown'])('returns null for the unmatched secret %j', async (secret) => {
    await seedToken();

    expect(await service.authenticate(secret)).toBeNull();
  });

  it('returns null for a revoked token', async () => {
    await seedToken({ revokedAt: new Date() });

    expect(await service.authenticate(SECRET)).toBeNull();
  });

  it('returns null when the creator does not exist', async () => {
    await seedToken({ createdByUserId: 999 });

    expect(await service.authenticate(SECRET)).toBeNull();
  });

  it.each([UserStatus.PENDING, UserStatus.DENIED])('returns null for a %s creator', async (status) => {
    await seedToken();
    creator.status = status;

    expect(await service.authenticate(SECRET)).toBeNull();
  });

  it('updates only lastUsedAt of the given token', async () => {
    const used = await seedToken();
    const other = await seedToken({ tokenHash: 'other' });
    const before = { ...used };

    await service.markUsed(used.id);

    expect(used).toStrictEqual({ ...before, lastUsedAt: expect.any(Date) });
    expect(other.lastUsedAt).toBeNull();
  });
});
