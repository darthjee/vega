import { Get, RequestMethod } from '@nestjs/common';
import { discoverControllers, KNOWN_CONTROLLERS, routesOf, type RouteEntry } from './support/route-discovery.js';
import { AdminOnly } from '../../src/core/admin-only.decorator.js';
import { AllowApiToken } from '../../src/core/allow-api-token.decorator.js';
import { OwnerScopedController } from '../../src/core/owner-scoped.decorator.js';
import { Public } from '../../src/core/public.decorator.js';

// Keeps the API-token opt-in safe by construction: `@AllowApiToken()` is only valid on an
// owner-scoped route (the token's owner is matched against it) that is neither `@Public()` (no
// authentication) nor `@AdminOnly()` (a token never grants admin access). Only static decorator
// metadata is read — no app bootstrap, no DB.

function unsafeOptIns(routes: RouteEntry[]): string[] {
  return routes
    .filter((route) => route.apiTokenResource !== undefined)
    .filter((route) => !route.ownerScoped || route.isPublic || route.adminOnly)
    .map((route) => `${route.controller}#${route.method} ${RequestMethod[route.httpMethod]} ${route.path}`);
}

// Fixtures proving the check actually detects violations (never registered anywhere).
@OwnerScopedController('fixture-tokens')
class OwnerScopedTokenController {
  @Get('valid.json')
  @AllowApiToken('channel')
  valid(): void {}

  @Get('public.json')
  @AllowApiToken('channel')
  @Public()
  open(): void {}

  @Get('admin.json')
  @AllowApiToken('channel')
  @AdminOnly()
  admin(): void {}

  @Get('closed-public.json')
  @Public()
  closedPublic(): void {}
}

class UnscopedTokenController {
  @Get('unscoped.json')
  @AllowApiToken('channel')
  unscoped(): void {}
}

@AllowApiToken('channel')
class ClassLevelTokenController {
  @Get('inherited.json')
  inherited(): void {}
}

describe('API-token opt-in coverage', () => {
  let routes: RouteEntry[];

  beforeAll(async () => {
    const controllers = await discoverControllers();

    expect(controllers.map((controller) => controller.name)).toEqual(expect.arrayContaining(KNOWN_CONTROLLERS));
    routes = controllers.flatMap(routesOf);
  });

  it('opts in only owner-scoped routes that are neither public nor admin-only', () => {
    const unsafe = unsafeOptIns(routes);

    if (unsafe.length > 0) {
      throw new Error(
        `Routes with an unsafe @AllowApiToken: ${unsafe.join(', ')}. ` +
          'Opt in only @OwnerScoped() routes that are neither @Public() nor @AdminOnly().',
      );
    }

    expect(unsafe).toEqual([]);
  });

  describe('the check itself', () => {
    it('flags public and admin-only opt-ins but not a plain owner-scoped one', () => {
      expect(unsafeOptIns(routesOf(OwnerScopedTokenController))).toEqual([
        'OwnerScopedTokenController#open GET fixture-tokens/public.json',
        'OwnerScopedTokenController#admin GET fixture-tokens/admin.json',
      ]);
    });

    it('flags an opt-in on a route that is not owner-scoped, declared on the route or the controller', () => {
      expect([UnscopedTokenController, ClassLevelTokenController].flatMap(routesOf).map(({ method }) => method))
        .toEqual(['unscoped', 'inherited']);
      expect([UnscopedTokenController, ClassLevelTokenController].flatMap((fixture) => unsafeOptIns(routesOf(fixture))))
        .toHaveLength(2);
    });
  });
});
