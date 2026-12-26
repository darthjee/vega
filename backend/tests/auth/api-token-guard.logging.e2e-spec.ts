import { gadget, useApiTokenGuardTestApp } from './api-token-guard.e2e-test-support.js';
import { ALICE, ALICE_ORG } from './api-token.controller.e2e-test-support.js';
import { hashToken } from '../../src/core/token-hash.js';
import { clearConsoleSpies, createConsoleSpies, restoreConsoleSpies } from '../core/console-spies.test-support.js';

describe('ApiTokenGuard logging (e2e)', () => {
  const consoleSpies = createConsoleSpies();
  const writes: jest.SpyInstance[] = [process.stdout, process.stderr].map((stream) => jest.spyOn(stream, 'write'));
  const ctx = useApiTokenGuardTestApp();

  const logged = (): string =>
    JSON.stringify([
      ...Object.values(consoleSpies).map((spy) => spy.mock.calls),
      ...writes.map((spy) => spy.mock.calls.map(([chunk]) => String(chunk))),
    ]);

  const expectNoSecret = (token: string): void => {
    expect(logged()).not.toContain(token);
    expect(logged()).not.toContain(hashToken(token));
  };

  beforeEach(() => {
    clearConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockClear());
  });

  afterAll(() => {
    restoreConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockRestore());
  });

  it('never logs the token on a successful attempt', async () => {
    const { token } = await ctx.issue(null, ALICE);
    clearConsoleSpies(consoleSpies);

    await ctx.bearer('get', gadget(null), token).expect(200);

    expect(logged()).toContain('/gadgets/scope.json');
    expectNoSecret(token);
  });

  it('never logs the token on failed attempts', async () => {
    const { id, token } = await ctx.issue(null, ALICE);

    await ctx.bearer('get', gadget(ALICE_ORG), token).expect(404);
    await ctx.bearer('get', gadget(null, 'closed'), token).expect(401);
    ctx.tokens.rows.find((row) => row.id === id)!.revokedAt = new Date();
    await ctx.bearer('get', gadget(null), token).expect(401);

    expect(logged()).toContain('/gadgets/scope.json');
    expectNoSecret(token);
  });

  it('never logs the token when the lookup fails', async () => {
    const { token } = await ctx.issue(null, ALICE);
    const findOne = jest.spyOn(ctx.tokens, 'findOne').mockRejectedValueOnce(new Error('lookup failed'));

    await ctx.bearer('get', gadget(null), token).expect(500);
    findOne.mockRestore();

    expect(logged()).toContain('lookup failed');
    expectNoSecret(token);
  });
});
