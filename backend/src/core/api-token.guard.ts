import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ALLOW_API_TOKEN_KEY } from './allow-api-token.decorator.js';
import { API_TOKEN_LOOKUP, type ApiTokenLookup, type AuthenticatedApiToken } from './api-token-lookup.js';
import type { OwnerScope } from './owner-context.js';
import { ownerNotFound, parseOrgId } from './parse-org-id.js';

const INVALID_TOKEN_MESSAGE = 'Invalid or expired access token';
// The scheme is case-insensitive; an empty or malformed value is still a Bearer request.
const BEARER_PATTERN = /^bearer(?:\s+(.*))?$/i;

/**
 * Global guard authenticating Bearer API tokens on `@AllowApiToken()` routes, registered as an
 * `APP_GUARD` after `OriginGuard` and before `JwtGuard`. Routes that do not opt in ignore the
 * `Authorization` header, and so do opted-in routes unless it uses the `Bearer` scheme (the
 * cookie path then applies). A Bearer request is authenticated by the token alone, with no
 * cookie fallback:
 *
 * - unknown or revoked token, missing or non-`approved` creator: `401`;
 * - a token used under another owner's path (including a malformed `:orgId`) or on a route of
 *   another resource type: the uniform `404`.
 *
 * On success it sets `request.user` (the token's creator, never an admin) and
 * `request.apiToken`, which makes `JwtGuard` pass, and records the use. Membership and role stay
 * with `OwnerContextGuard`; the handler must still check `apiToken.resourceId`. The header and
 * the secret are never logged.
 */
@Injectable()
export class ApiTokenGuard implements CanActivate {
  private readonly reflector: Reflector;
  private readonly lookup: ApiTokenLookup;

  /**
   * @param {Reflector} reflector - Reads the `@AllowApiToken()` route metadata.
   * @param {ApiTokenLookup} lookup - Resolves the presented secret and records its use.
   */
  constructor(reflector: Reflector, @Inject(API_TOKEN_LOOKUP) lookup: ApiTokenLookup) {
    this.reflector = reflector;
    this.lookup = lookup;
  }

  /**
   * Authenticates the request's Bearer token when the route opts in; otherwise lets the request
   * through untouched.
   * @param {ExecutionContext} context - The current request's execution context.
   * @returns {Promise<boolean>} Whether the request may proceed (rejections throw `401` or `404`).
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const resourceType = this.reflector.getAllAndOverride<string | undefined>(ALLOW_API_TOKEN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (resourceType === undefined) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const bearer = BEARER_PATTERN.exec(request.headers.authorization ?? '');

    if (bearer) {
      await this.#authenticate(request, bearer[1] ?? '', resourceType);
    }

    return true;
  }

  async #authenticate(request: Request, rawToken: string, resourceType: string): Promise<void> {
    const token = await this.#findToken(rawToken);

    this.#assertOwner(token.owner, request.params?.orgId);

    if (token.resourceType !== resourceType) {
      throw ownerNotFound();
    }

    request.user = { sub: token.user.id, username: token.user.username, isAdmin: false };
    request.apiToken = { id: token.tokenId, resourceType: token.resourceType, resourceId: token.resourceId };
    await this.lookup.markUsed(token.tokenId);
  }

  async #findToken(rawToken: string): Promise<AuthenticatedApiToken> {
    const token = await this.lookup.authenticate(rawToken);

    if (!token) {
      throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
    }

    return token;
  }

  // A personal token works only without `:orgId`; an organization token only under its own.
  #assertOwner(owner: OwnerScope, rawOrgId: unknown): void {
    if (owner.kind === 'user') {
      if (rawOrgId !== undefined) {
        throw ownerNotFound();
      }
      return;
    }

    if (rawOrgId === undefined || parseOrgId(rawOrgId) !== owner.organizationId) {
      throw ownerNotFound();
    }
  }
}
