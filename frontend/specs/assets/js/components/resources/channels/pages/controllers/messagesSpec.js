import { mergeMessages } from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/messages.js';

describe('mergeMessages', () => {
  const list = (...sequences) => sequences.map((sequence) => ({ sequence }));

  it('keys by sequence and sorts ascending', () => {
    expect(mergeMessages(list(3, 4), list(5, 1, 4))).toEqual(list(1, 3, 4, 5));
  });

  it('starts from nothing', () => {
    expect(mergeMessages(null, list(2, 1))).toEqual(list(1, 2));
  });
});
