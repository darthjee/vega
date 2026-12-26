import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { RequestApiToken } from './request-api-token.js';

/**
 * Reads the API token scope off the request, populated by `ApiTokenGuard`. Exported separately
 * from the `@CurrentApiToken()` decorator so the unit spec can call it directly.
 * @param {unknown} _data - Unused; required by `createParamDecorator`'s signature.
 * @param {ExecutionContext} context - The current execution context.
 * @returns {RequestApiToken | undefined} The token scope, `undefined` on cookie requests.
 */
export const getCurrentApiToken = (_data: unknown, context: ExecutionContext): RequestApiToken | undefined =>
  context.switchToHttp().getRequest<Request>().apiToken;

/**
 * Param decorator injecting the token scope of a Bearer-authenticated request into a handler of
 * an `@AllowApiToken()` route (`undefined` when the request used the cookie).
 */
export const CurrentApiToken = createParamDecorator(getCurrentApiToken);
