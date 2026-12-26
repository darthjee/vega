import type { ApiToken } from './entities/api-token.entity.js';

/** The fields every public view of a token shares. Never carries the hash or the owner. */
interface ApiTokenBaseResponse {
  id: number;
  label: string;
  resourceType: string;
  resourceId: number;
  createdAt: Date;
}

/** The create response: the only place the raw secret appears. */
export interface CreatedApiTokenResponse extends ApiTokenBaseResponse {
  token: string;
}

/** The public view of a token in the list. */
export interface ApiTokenResponse extends ApiTokenBaseResponse {
  lastUsedAt: Date | null;
}

/**
 * Serializes a newly created token (an allowlist: entities are never returned).
 * @param {ApiToken} apiToken - The stored row.
 * @param {string} token - The raw secret.
 * @returns {CreatedApiTokenResponse} Exactly `{ id, token, label, resourceType, resourceId, createdAt }`.
 */
export function serializeCreatedApiToken(apiToken: ApiToken, token: string): CreatedApiTokenResponse {
  return {
    id: apiToken.id,
    token,
    label: apiToken.label,
    resourceType: apiToken.resourceType,
    resourceId: apiToken.resourceId,
    createdAt: apiToken.createdAt,
  };
}

/**
 * Serializes a token for the list (an allowlist: neither the secret nor its hash).
 * @param {ApiToken} apiToken - The stored row.
 * @returns {ApiTokenResponse} Exactly `{ id, label, resourceType, resourceId, createdAt, lastUsedAt }`.
 */
export function serializeApiToken(apiToken: ApiToken): ApiTokenResponse {
  return {
    id: apiToken.id,
    label: apiToken.label,
    resourceType: apiToken.resourceType,
    resourceId: apiToken.resourceId,
    createdAt: apiToken.createdAt,
    lastUsedAt: apiToken.lastUsedAt,
  };
}
