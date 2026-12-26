import { Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  serializeApiToken,
  serializeCreatedApiToken,
  type ApiTokenResponse,
  type CreatedApiTokenResponse,
} from './api-token-response.js';
import { ApiTokenService } from './api-token.service.js';
import { CreateApiTokenDto } from './dto/create-api-token.dto.js';
import type { AccessTokenPayload } from '../core/access-token-payload.js';
import { CurrentOwner } from '../core/current-owner.decorator.js';
import { CurrentUser } from '../core/current-user.decorator.js';
import { MinOrgRole } from '../core/min-org-role.decorator.js';
import { OrgRole } from '../core/org-role.js';
import type { OwnerContext } from '../core/owner-context.js';
import { OwnerScopedCollection } from '../core/owner-scoped.decorator.js';
import { parseId } from '../core/parse-id.js';
import { StrictBody } from '../core/strict-validation.pipe.js';

/**
 * API token routes, mounted at `/api-tokens...` (personal) and `/orgs/:orgId/api-tokens...`
 * (organization) by `@OwnerScopedCollection('api-tokens')`, user-scoped, with writes invalidating
 * the owner's `api-tokens` paths. They authenticate with the cookie session only: a token cannot
 * manage tokens. Listing needs membership; creating and revoking need `admin`. Thin: each handler
 * calls one `ApiTokenService` method and serializes through an allowlist.
 */
@OwnerScopedCollection('api-tokens')
export class ApiTokenController {
  private readonly apiTokenService: ApiTokenService;

  /**
   * @param {ApiTokenService} apiTokenService - API token management.
   */
  constructor(apiTokenService: ApiTokenService) {
    this.apiTokenService = apiTokenService;
  }

  /**
   * `GET /api-tokens.json`. Lists the owner's tokens that are not revoked. Any member.
   * @param {OwnerContext} owner - The request's owner.
   * @returns {Promise<ApiTokenResponse[]>} The tokens, ordered by id.
   */
  @Get('api-tokens.json')
  async index(@CurrentOwner() owner: OwnerContext): Promise<ApiTokenResponse[]> {
    const apiTokens = await this.apiTokenService.list(owner);

    return apiTokens.map(serializeApiToken);
  }

  /**
   * `POST /api-tokens.json`. Creates a token; the response alone carries its secret. Needs `admin`.
   * @param {OwnerContext} owner - The request's owner.
   * @param {AccessTokenPayload} user - The caller, recorded as the creator.
   * @param {CreateApiTokenDto} dto - The label and resource scope (only fields accepted).
   * @returns {Promise<CreatedApiTokenResponse>} The created token and its secret.
   */
  @Post('api-tokens.json')
  @MinOrgRole(OrgRole.ADMIN)
  async create(
    @CurrentOwner() owner: OwnerContext,
      @CurrentUser() user: AccessTokenPayload,
      @StrictBody() dto: CreateApiTokenDto,
  ): Promise<CreatedApiTokenResponse> {
    const { apiToken, token } = await this.apiTokenService.create(owner, user.sub, dto);

    return serializeCreatedApiToken(apiToken, token);
  }

  /**
   * `DELETE /api-tokens/:id.json`. Revokes a token; repeating it is not an error. Needs `admin`.
   * @param {OwnerContext} owner - The request's owner.
   * @param {string} rawId - The raw `:id` route parameter.
   * @returns {Promise<void>} No body (204).
   */
  @Delete('api-tokens/:id.json')
  @MinOrgRole(OrgRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async revoke(@CurrentOwner() owner: OwnerContext, @Param('id') rawId: string): Promise<void> {
    await this.apiTokenService.revoke(owner, parseId(rawId));
  }
}
