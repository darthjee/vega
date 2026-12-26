import resourceTypes from '../../../../../assets/js/utils/apiTokens/resourceTypes.js';

describe('resourceTypes', () => {
  it('registers no resource type yet', () => {
    expect(resourceTypes).toEqual([]);
  });
});
