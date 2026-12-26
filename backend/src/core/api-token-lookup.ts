import type { OwnerScope } from './owner-context.js';

/**
 * Injection token for the Core-owned API-token lookup port. `ApiTokenGuard`
 * depends on it; the Auth module provides the implementation, so `core/` never
 * imports `auth/`.
 */
export const API_TOKEN_LOOKUP = Symbol('API_TOKEN_LOOKUP');

/** What a live API token of an approved creator authenticates as. */
export interface AuthenticatedApiToken {
  tokenId: number;
  owner: OwnerScope;
  resourceType: string;
  resourceId: number;
  user: { id: number; username: string };
}

/**
 * Port resolving a presented API token to its owner, resource scope and creator.
 */
export interface ApiTokenLookup {
  /**
   * Finds the live token matching the raw secret.
   * @param {string} rawToken - The presented secret, as received.
   * @returns {Promise<AuthenticatedApiToken | null>} The token's identity, or `null` when the
   *   token is unknown or revoked, or its creator is missing or not `approved`.
   */
  authenticate(rawToken: string): Promise<AuthenticatedApiToken | null>;

  /**
   * Records a successful authentication by setting the token's `last_used_at`.
   * @param {number} tokenId - The accepted token's id.
   * @returns {Promise<void>} Resolves once the timestamp is stored.
   */
  markUsed(tokenId: number): Promise<void>;
}
