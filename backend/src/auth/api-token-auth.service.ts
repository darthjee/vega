import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ApiToken } from './entities/api-token.entity.js';
import { User, UserStatus } from './entities/user.entity.js';
import type { ApiTokenLookup, AuthenticatedApiToken } from '../core/api-token-lookup.js';
import type { OwnerScope } from '../core/owner-context.js';
import { hashToken } from '../core/token-hash.js';

/**
 * The Auth module's implementation of Core's `API_TOKEN_LOOKUP` port, used by `ApiTokenGuard`.
 * The raw secret is only hashed: it never reaches a query or a log call, and no dummy-hash
 * fallback is needed for an indexed lookup on a uniformly distributed hash. Only `approved`
 * creators authenticate, whatever the approval flag says, and `isAdmin` is never read out.
 * Database errors propagate.
 */
@Injectable()
export class ApiTokenAuthService implements ApiTokenLookup {
  private readonly tokenRepository: Repository<ApiToken>;
  private readonly userRepository: Repository<User>;

  /**
   * @param {Repository<ApiToken>} tokenRepository - The API token repository.
   * @param {Repository<User>} userRepository - The user repository.
   */
  constructor(
    @InjectRepository(ApiToken) tokenRepository: Repository<ApiToken>,
    @InjectRepository(User) userRepository: Repository<User>,
  ) {
    this.tokenRepository = tokenRepository;
    this.userRepository = userRepository;
  }

  /**
   * Finds the live token whose hash matches the secret, with its `approved` creator.
   * @param {string} rawToken - The presented secret.
   * @returns {Promise<AuthenticatedApiToken | null>} The token's identity, or `null` when the
   *   token is unknown or revoked, or its creator is missing or not `approved`.
   */
  async authenticate(rawToken: string): Promise<AuthenticatedApiToken | null> {
    const token = await this.tokenRepository.findOne({
      where: { tokenHash: hashToken(rawToken), revokedAt: IsNull() },
    });

    if (!token) {
      return null;
    }

    const creator = await this.userRepository.findOne({ where: { id: token.createdByUserId } });

    if (creator?.status !== UserStatus.APPROVED) {
      return null;
    }

    return {
      tokenId: token.id,
      owner: this.#ownerOf(token),
      resourceType: token.resourceType,
      resourceId: token.resourceId,
      user: { id: creator.id, username: creator.username },
    };
  }

  /**
   * Sets the token's `lastUsedAt` to now, changing nothing else.
   * @param {number} tokenId - The accepted token's id.
   * @returns {Promise<void>} Resolves once stored.
   */
  async markUsed(tokenId: number): Promise<void> {
    await this.tokenRepository.update({ id: tokenId }, { lastUsedAt: new Date() });
  }

  // The CHECK constraint guarantees exactly one owner column is set.
  #ownerOf(token: ApiToken): OwnerScope {
    if (token.userId !== null) {
      return { kind: 'user', userId: token.userId };
    }

    return { kind: 'organization', organizationId: token.organizationId as number };
  }
}
