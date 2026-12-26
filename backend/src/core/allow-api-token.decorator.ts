import { SetMetadata } from '@nestjs/common';

export const ALLOW_API_TOKEN_KEY = 'allowApiToken';

/**
 * Opts a route (or an entire controller) in to Bearer API-token authentication, enforced by the
 * global `ApiTokenGuard`. Only tokens scoped to `resourceType` are accepted; the handler must
 * still check the token's `resourceId` (read through `@CurrentApiToken()`) against the resource
 * it addresses. Use only on `@OwnerScoped()` routes that are neither `@Public()` nor
 * `@AdminOnly()` (a coverage spec enforces it).
 * @param {string} resourceType - The kind of resource the route addresses.
 * @returns {MethodDecorator & ClassDecorator} The metadata decorator.
 */
export const AllowApiToken = (resourceType: string): ReturnType<typeof SetMetadata> =>
  SetMetadata(ALLOW_API_TOKEN_KEY, resourceType);
