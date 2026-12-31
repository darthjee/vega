import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ApiToken } from './entities/api-token.entity.js';
import { type OwnerScope, ownerWhere } from '../core/owner-context.js';
import { ownerNotFound } from '../core/parse-id.js';
import { hashToken } from '../core/token-hash.js';

/** Static prefix making an API token recognizable (e.g. to a secret scanner). */
export const API_TOKEN_PREFIX = 'vga_';

const API_TOKEN_RANDOM_BYTES = 48;

/** The caller-chosen fields of a new token. */
export interface NewApiToken {
  label: string;
  resourceType: string;
  resourceId: number;
}

/** A new token: the stored row and the raw secret, which exists nowhere else. */
export interface CreatedApiToken {
  token: string;
  apiToken: ApiToken;
}

/**
 * Creates, lists and revokes API tokens (see `docs/agents/modules/auth/api-tokens.md`), owned by
 * a user or an organization. Every method takes the request's owner and scopes each query to it.
 * Only the SHA-256 hash of a secret is stored; a token never rotates, and the only later change
 * made here is setting `revokedAt`. Roles are not checked here (`@MinOrgRole` already did), there
 * is no global-admin bypass, and secrets and labels are never logged.
 */
@Injectable()
export class ApiTokenService {
  private readonly repository: Repository<ApiToken>;

  /**
   * @param {Repository<ApiToken>} repository - The API token repository.
   */
  constructor(@InjectRepository(ApiToken) repository: Repository<ApiToken>) {
    this.repository = repository;
  }

  /**
   * Creates a token for the owner.
   * @param {OwnerScope} owner - The data owner (the only source of the owner columns).
   * @param {number} createdByUserId - The calling user.
   * @param {NewApiToken} fields - The validated label and resource scope.
   * @returns {Promise<CreatedApiToken>} The raw secret and the stored row.
   */
  async create(owner: OwnerScope, createdByUserId: number, fields: NewApiToken): Promise<CreatedApiToken> {
    const token = `${API_TOKEN_PREFIX}${randomBytes(API_TOKEN_RANDOM_BYTES).toString('hex')}`;
    const ownerColumns =
      owner.kind === 'user'
        ? { userId: owner.userId, organizationId: null }
        : { userId: null, organizationId: owner.organizationId };
    const apiToken = await this.repository.save(
      this.repository.create({
        tokenHash: hashToken(token),
        ...ownerColumns,
        createdByUserId,
        label: fields.label,
        resourceType: fields.resourceType,
        resourceId: fields.resourceId,
        lastUsedAt: null,
        revokedAt: null,
      }),
    );

    return { token, apiToken };
  }

  /**
   * Lists the owner's tokens that are not revoked, ordered by id.
   * @param {OwnerScope} owner - The data owner.
   * @returns {Promise<ApiToken[]>} The live tokens.
   */
  async list(owner: OwnerScope): Promise<ApiToken[]> {
    return this.repository.find({ where: { ...ownerWhere(owner), revokedAt: IsNull() }, order: { id: 'ASC' } });
  }

  /**
   * Revokes one of the owner's tokens. Revoking an already revoked token succeeds and keeps the
   * first `revokedAt`: the update only matches a live row.
   * @param {OwnerScope} owner - The data owner.
   * @param {number} id - The token id.
   * @returns {Promise<void>} Resolves once the token is revoked.
   * @throws {NotFoundException} The uniform 404 when the owner has no such token.
   */
  async revoke(owner: OwnerScope, id: number): Promise<void> {
    const where = { id, ...ownerWhere(owner) };
    const { affected } = await this.repository.update({ ...where, revokedAt: IsNull() }, { revokedAt: new Date() });

    if (!affected && !(await this.repository.findOne({ where }))) {
      throw ownerNotFound();
    }
  }
}
