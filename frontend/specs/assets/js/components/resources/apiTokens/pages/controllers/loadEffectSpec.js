import buildLoadEffect from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/loadEffect.js';

describe('buildLoadEffect', () => {
  it('starts the load, active until the cleanup runs', () => {
    let isActive;
    const cleanup = buildLoadEffect((check) => { isActive = check; })();

    expect(isActive()).toBeTrue();

    cleanup();

    expect(isActive()).toBeFalse();
  });
});
