import 'express';
import type { AccessTokenPayload } from '../core/access-token-payload.js';
import type { OwnerContext } from '../core/owner-context.js';
import type { RequestApiToken } from '../core/request-api-token.js';

declare module 'express' {
  interface Request {
    user?: AccessTokenPayload;
    ownerContext?: OwnerContext;
    apiToken?: RequestApiToken;
  }
}
