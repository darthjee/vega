import ScopeNamesLoader from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/ScopeNamesLoader.js';

const CONTEXTS = [{ kind: 'personal' }, { kind: 'organization', orgId: 5 }];
const TOKENS = [
  { id: 1, resourceType: 'chat', resourceId: 3 },
  { id: 2, resourceType: 'chat', resourceId: 4 },
  { id: 3, resourceType: 'unknown', resourceId: 1 },
];

describe('ScopeNamesLoader', () => {
  let chat;
  let other;
  let onResolved;

  beforeEach(() => {
    chat = { type: 'chat', loadResources: jasmine.createSpy('chat').and.resolveTo([{ id: 3, name: 'General' }]) };
    other = { type: 'other', loadResources: jasmine.createSpy('other').and.resolveTo([]) };
    onResolved = jasmine.createSpy('onResolved');
  });

  CONTEXTS.forEach((context) => {
    it(`calls each present type's loader once per visit in the ${context.kind} context`, async () => {
      const loader = new ScopeNamesLoader();

      await loader.load(context, TOKENS, [chat, other], onResolved);
      await loader.load(context, TOKENS, [chat, other], onResolved);

      expect(chat.loadResources).toHaveBeenCalledOnceWith(context);
      expect(other.loadResources).not.toHaveBeenCalled();
      expect(onResolved).toHaveBeenCalledOnceWith('chat', new Map([[3, 'General']]));
    });
  });

  it('does nothing while the list is loading', async () => {
    await new ScopeNamesLoader().load(CONTEXTS[0], null, [chat], onResolved);

    expect(chat.loadResources).not.toHaveBeenCalled();
  });

  it('reports nothing when a loader fails', async () => {
    chat.loadResources.and.rejectWith(new Error('offline'));

    await new ScopeNamesLoader().load(CONTEXTS[0], TOKENS, [chat], onResolved);

    expect(onResolved).not.toHaveBeenCalled();
  });
});
