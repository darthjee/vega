import { ALICE, collection, member, NEW_TOKEN, useApiTokenTestApp } from './api-token.controller.e2e-test-support.js';
import { hashToken } from '../../src/core/token-hash.js';
import { clearConsoleSpies, createConsoleSpies, restoreConsoleSpies } from '../core/console-spies.test-support.js';

const LABEL = 'label-that-must-not-be-logged';

describe('ApiTokenController logging (e2e)', () => {
  const consoleSpies = createConsoleSpies();
  const writes: jest.SpyInstance[] = [process.stdout, process.stderr].map((stream) => jest.spyOn(stream, 'write'));
  const ctx = useApiTokenTestApp();

  // Console arguments are serialized as they are (attributes included); stream chunks as text.
  const logged = (): string =>
    JSON.stringify([
      ...Object.values(consoleSpies).map((spy) => spy.mock.calls),
      ...writes.map((spy) => spy.mock.calls.map(([chunk]) => String(chunk))),
    ]);

  beforeEach(() => {
    clearConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockClear());
  });

  afterAll(() => {
    restoreConsoleSpies(consoleSpies);
    writes.forEach((spy) => spy.mockRestore());
  });

  it('never logs the secret, its hash or the label on create, list and revoke', async () => {
    const created = await ctx.send('post', collection(null), ALICE, { ...NEW_TOKEN, label: LABEL }).expect(201);
    await ctx.send('get', collection(null), ALICE).expect(200);
    await ctx.send('delete', member(null, created.body.id), ALICE).expect(204);

    expect(logged()).not.toContain(created.body.token);
    expect(logged()).not.toContain(hashToken(created.body.token));
    expect(logged()).not.toContain(LABEL);
  });

  it('logs a failed create without the secret or the label', async () => {
    let stored = '';
    const save = jest.spyOn(ctx.tokens, 'save').mockImplementationOnce(async (row) => {
      stored = row.tokenHash;
      throw new Error('insert failed');
    });

    await ctx.send('post', collection(null), ALICE, { ...NEW_TOKEN, label: LABEL }).expect(500);
    save.mockRestore();

    expect(logged()).toContain('insert failed');
    expect(logged()).not.toMatch(/vga_[0-9a-f]{96}/);
    expect(logged()).not.toContain(stored);
    expect(logged()).not.toContain(LABEL);
  });
});
