import { Controller, Get, type MiddlewareConsumer, Module, type NestModule, Post } from '@nestjs/common';
import request from 'supertest';
import {
  type ApiTokenTestContext,
  collection,
  NEW_TOKEN,
  useApiTokenTestApp,
} from './api-token.controller.e2e-test-support.js';
import type { AccessTokenPayload } from '../../src/core/access-token-payload.js';
import { AdminOnly } from '../../src/core/admin-only.decorator.js';
import { AllowApiToken } from '../../src/core/allow-api-token.decorator.js';
import { CurrentApiToken } from '../../src/core/current-api-token.decorator.js';
import { CurrentOwner } from '../../src/core/current-owner.decorator.js';
import { CurrentUser } from '../../src/core/current-user.decorator.js';
import { MinOrgRole } from '../../src/core/min-org-role.decorator.js';
import { OrgRole } from '../../src/core/org-role.js';
import type { OwnerContext } from '../../src/core/owner-context.js';
import { OwnerScopedController } from '../../src/core/owner-scoped.decorator.js';
import type { RequestApiToken } from '../../src/core/request-api-token.js';
import { RequestContextMiddleware } from '../../src/core/request-context.middleware.js';

type Method = 'get' | 'post';

export interface Seen {
  owner: OwnerContext;
  user: AccessTokenPayload;
  apiToken: RequestApiToken | null;
}

function seen(owner: OwnerContext, user: AccessTokenPayload, apiToken?: RequestApiToken): Seen {
  return { owner, user, apiToken: apiToken ?? null };
}

/** Lets a spec hold the `slow.json` handler open: `enter` runs when the handler starts. */
export const slowHandler: { enter: () => void; release: Promise<void> } = {
  enter: () => undefined,
  release: Promise.resolve(),
};

// Test-only controllers (never registered in the app): no production route opts in.
@OwnerScopedController('gadgets')
export class GadgetsTestController {
  @Get('scope.json')
  @AllowApiToken('channel')
  scope(
    @CurrentOwner() owner: OwnerContext,
    @CurrentUser() user: AccessTokenPayload,
    @CurrentApiToken() apiToken?: RequestApiToken,
  ): Seen {
    return seen(owner, user, apiToken);
  }

  @Post('scope.json')
  @AllowApiToken('channel')
  @MinOrgRole(OrgRole.USER)
  write(
    @CurrentOwner() owner: OwnerContext,
    @CurrentUser() user: AccessTokenPayload,
    @CurrentApiToken() apiToken?: RequestApiToken,
  ): Seen {
    return seen(owner, user, apiToken);
  }

  @Post('manage.json')
  @AllowApiToken('channel')
  @MinOrgRole(OrgRole.ADMIN)
  manage(): object {
    return { ok: true };
  }

  @Get('slow.json')
  @AllowApiToken('channel')
  async slow(): Promise<object> {
    slowHandler.enter();
    await slowHandler.release;
    return { ok: true };
  }

  @Get('closed.json')
  closed(@CurrentUser() user: AccessTokenPayload, @CurrentApiToken() apiToken?: RequestApiToken): object {
    return { user, apiToken: apiToken ?? null };
  }
}

// An opt-in the coverage spec forbids, to prove the guard grants no admin access even then.
@Controller('admin-gadgets')
export class AdminGadgetsTestController {
  @Get('index.json')
  @AllowApiToken('channel')
  @AdminOnly()
  index(): object {
    return { ok: true };
  }
}

// Applies the global access log as `AppModule` does, so log capture covers it.
@Module({})
class AccessLogTestModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('{*splat}');
  }
}

export interface ApiTokenGuardTestContext extends ApiTokenTestContext {
  issue: (orgId: number | null, username: string, fields?: object) => Promise<{ id: number; token: string }>;
  bearer: (method: Method, path: string, token: string) => request.Test;
}

/**
 * The URL of a test-only route in an owner context.
 * @param {number | null} orgId - The organization id, or `null` for the personal context.
 * @param {string} name - The route name, without `.json`.
 * @returns {string} `/gadgets/<name>.json`, prefixed by the organization when there is one.
 */
export function gadget(orgId: number | string | null, name: string = 'scope'): string {
  return `${orgId === null ? '' : `/orgs/${orgId}`}/gadgets/${name}.json`;
}

/**
 * The API-token e2e app plus `ApiTokenGuard`, the access log and the test-only controllers. Must be called
 * synchronously inside a `describe` body.
 * @returns {ApiTokenGuardTestContext} The context, with token-issuing and Bearer request helpers.
 */
export function useApiTokenGuardTestApp(): ApiTokenGuardTestContext {
  const ctx = useApiTokenTestApp({
    apiTokenGuard: true,
    controllers: [GadgetsTestController, AdminGadgetsTestController],
    imports: [AccessLogTestModule],
  });

  const issue = async (
    orgId: number | null,
    username: string,
    fields: object = {},
  ): Promise<{ id: number; token: string }> => {
    const response = await ctx.send('post', collection(orgId), username, { ...NEW_TOKEN, ...fields }).expect(201);

    return response.body as { id: number; token: string };
  };

  const bearer = (method: Method, path: string, token: string): request.Test =>
    request(ctx.app.getHttpServer())[method](path).set('Authorization', `Bearer ${token}`);

  return Object.defineProperties(
    { issue, bearer },
    Object.getOwnPropertyDescriptors(ctx),
  ) as unknown as ApiTokenGuardTestContext;
}
