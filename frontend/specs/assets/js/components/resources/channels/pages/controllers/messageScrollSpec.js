import {
  applyScroll,
  createScrollMemory,
  trackScroll,
} from '../../../../../../../../assets/js/components/resources/channels/pages/controllers/messageScroll.js';

describe('messageScroll', () => {
  const HEIGHT = 100;
  let element;
  let memory;
  let shown;

  const show = (...sequences) => {
    shown = sequences;
    element.scrollHeight = sequences.length * HEIGHT;
    applyScroll(element, memory, sequences.map((sequence) => ({ sequence })));
  };

  beforeEach(() => {
    memory = createScrollMemory();
    element = {
      scrollTop: 0,
      scrollHeight: 0,
      clientHeight: 200,
      querySelector: (selector) => {
        const index = shown.indexOf(Number(selector.match(/\d+/)[0]));

        return index === -1 ? null : { offsetTop: index * HEIGHT };
      },
    };
  });

  const scrollTo = (top) => {
    element.scrollTop = top;
    trackScroll(element, memory);
  };

  it('starts at the bottom', () => {
    show(5, 6, 7);

    expect(element.scrollTop).toBe(300);
  });

  it('does nothing without messages', () => {
    show();

    expect(element.scrollTop).toBe(0);
    expect(memory.first).toBeNull();
  });

  it('follows appended messages when at the bottom, with some tolerance', () => {
    show(5, 6, 7);
    scrollTo(95);
    show(5, 6, 7, 8);

    expect(element.scrollTop).toBe(400);
  });

  it('does not move a reader who scrolled up', () => {
    show(5, 6, 7);
    scrollTo(10);
    show(5, 6, 7, 8);

    expect(element.scrollTop).toBe(10);
  });

  it('keeps the position when messages are prepended', () => {
    show(5, 6, 7);
    scrollTo(10);
    show(3, 4, 5, 6, 7);

    expect(element.scrollTop).toBe(210);
  });

  it('keeps the position when the previously first message is gone', () => {
    show(5, 6, 7);
    scrollTo(10);
    show(8, 9, 10);

    expect(element.scrollTop).toBe(10);
  });
});
