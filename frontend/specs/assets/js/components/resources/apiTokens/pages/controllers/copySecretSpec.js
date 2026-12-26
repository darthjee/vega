import copySecret, { COPY_STATUS } from '../../../../../../../../assets/js/components/resources/apiTokens/pages/controllers/copySecret.js';

describe('copySecret', () => {
  it('writes the secret to the clipboard', async () => {
    const clipboard = jasmine.createSpyObj('clipboard', ['writeText']);

    expect(await copySecret('raw', clipboard)).toBe(COPY_STATUS.COPIED);
    expect(clipboard.writeText).toHaveBeenCalledWith('raw');
  });

  it('reports a failed copy', async () => {
    const clipboard = { writeText: () => Promise.reject(new Error('denied')) };

    expect(await copySecret('raw', clipboard)).toBe(COPY_STATUS.FAILED);
  });

  it('reports an unavailable clipboard', async () => {
    expect(await copySecret('raw', null)).toBe(COPY_STATUS.FAILED);
  });
});
