import { currentOptions, loadResourceOptions } from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/resourceOptions.js';
import sessionExpiredError from '../../../../../../../support/sessionExpiredError.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];

describe('resourceOptions', () => {
  let entry;
  let setResult;

  beforeEach(() => {
    entry = { type: 'chat', loadResources: jasmine.createSpy('loadResources') };
    setResult = jasmine.createSpy('setResult');
  });

  describe('loadResourceOptions', () => {
    CONTEXTS.forEach((context) => {
      it(`loads the resources of the ${context.kind} owner`, async () => {
        entry.loadResources.and.resolveTo([{ id: 1, name: 'A' }]);

        await loadResourceOptions(context, entry, setResult);

        expect(entry.loadResources).toHaveBeenCalledWith(context);
        expect(setResult).toHaveBeenCalledWith({
          entry, status: 'loaded', items: [{ id: 1, name: 'A' }], error: null,
        });
      });
    });

    it('reports the failure of the loader', async () => {
      entry.loadResources.and.rejectWith(new Error('offline'));

      await loadResourceOptions(CONTEXTS[0], entry, setResult);

      expect(setResult).toHaveBeenCalledWith({
        entry, status: 'failed', items: [], error: 'offline',
      });
    });

    it('stays silent on an expired session', async () => {
      entry.loadResources.and.rejectWith(sessionExpiredError());

      await loadResourceOptions(CONTEXTS[0], entry, setResult);

      expect(setResult).not.toHaveBeenCalled();
    });

    it('ignores a late answer for a previous type', async () => {
      entry.loadResources.and.resolveTo([]);

      await loadResourceOptions(CONTEXTS[0], entry, setResult, () => false);

      expect(setResult).not.toHaveBeenCalled();
    });

    it('does nothing without a selected type', async () => {
      await loadResourceOptions(CONTEXTS[0], undefined, setResult);

      expect(setResult).not.toHaveBeenCalled();
    });
  });

  describe('currentOptions', () => {
    it('is idle without a type', () => {
      expect(currentOptions(null, undefined).status).toBe('idle');
    });

    it('is loading until the result of the selected type arrives', () => {
      expect(currentOptions(null, entry).status).toBe('loading');
      expect(currentOptions({ entry: {}, status: 'loaded' }, entry).status).toBe('loading');
    });

    it('returns the result of the selected type', () => {
      const result = { entry, status: 'loaded', items: [] };

      expect(currentOptions(result, entry)).toBe(result);
    });
  });
});
