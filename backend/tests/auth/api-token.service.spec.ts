import type { Repository } from 'typeorm';
import { createInMemoryRepo } from './support/in-memory-repo.js';
import { ApiTokenService } from '../../src/auth/api-token.service.js';
import type { ApiToken } from '../../src/auth/entities/api-token.entity.js';
import type { OwnerScope } from '../../src/core/owner-context.js';
import { hashToken } from '../../src/core/token-hash.js';

const OWNER: OwnerScope = { kind: 'user', userId: 1 };
const FIELDS = { label: 'agent', resourceType: 'channel', resourceId: 7 };

describe('ApiTokenService', () => {
  let repo: ReturnType<typeof createInMemoryRepo<ApiToken>>;
  let service: ApiTokenService;

  beforeEach(() => {
    repo = createInMemoryRepo<ApiToken>();
    service = new ApiTokenService(repo as unknown as Repository<ApiToken>);
  });

  it('generates a distinct secret per token, each scoped to the same resource', async () => {
    const first = await service.create(OWNER, 1, FIELDS);
    const second = await service.create(OWNER, 1, FIELDS);

    expect(first.token).not.toBe(second.token);
    await service.revoke(OWNER, first.apiToken.id);
    expect((await service.list(OWNER)).map(({ id }) => id)).toEqual([second.apiToken.id]);
  });

  it('stores a hash found only by the exact secret', async () => {
    const { token, apiToken } = await service.create(OWNER, 1, FIELDS);
    const altered = `${token.slice(0, -1)}${token.endsWith('0') ? '1' : '0'}`;

    expect(await repo.findOne({ where: { tokenHash: hashToken(token) } })).toBe(apiToken);
    expect(await repo.findOne({ where: { tokenHash: hashToken(altered) } })).toBeNull();
  });

  it('changes nothing but revokedAt when revoking', async () => {
    const { apiToken } = await service.create(OWNER, 1, FIELDS);
    const before = { ...apiToken };

    await service.revoke(OWNER, apiToken.id);

    expect(apiToken).toEqual({ ...before, revokedAt: expect.any(Date) });
  });

  it('answers 404 for a token of another owner', async () => {
    const { apiToken } = await service.create(OWNER, 1, FIELDS);

    await expect(service.revoke({ kind: 'user', userId: 2 }, apiToken.id)).rejects.toMatchObject({ status: 404 });
    expect(apiToken.revokedAt).toBeNull();
  });
});
