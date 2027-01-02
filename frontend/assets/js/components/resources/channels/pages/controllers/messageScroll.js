/** Distance from the end, in pixels, still counting as being at the newest message. */
export const BOTTOM_TOLERANCE = 8;

/**
 * Find the element of a message inside the scrollable box.
 *
 * @param {Element} element - The scrollable box.
 * @param {number} sequence - The message sequence.
 * @returns {number} The message's offset, `0` when it is not there.
 */
function offsetOf(element, sequence) {
  return element.querySelector(`[data-sequence="${sequence}"]`)?.offsetTop ?? 0;
}

/**
 * Create the memory the scroll rules keep between renders. A reader starts at the bottom.
 *
 * @returns {{atBottom: boolean, first: (number|null), firstOffset: number,
 *   last: (number|null)}} The memory.
 */
export function createScrollMemory() {
  return {
    atBottom: true, first: null, firstOffset: 0, last: null,
  };
}

/**
 * Record, on scroll, whether the reader is at the newest message.
 *
 * @param {Element} element - The scrollable box.
 * @param {object} memory - The scroll memory, updated in place.
 * @returns {void} Nothing.
 */
export function trackScroll(element, memory) {
  const distance = element.scrollHeight - element.scrollTop - element.clientHeight;

  memory.atBottom = distance <= BOTTOM_TOLERANCE;
}

/**
 * Adjust the scroll position after the shown messages changed.
 *
 * @description The first messages are shown at the bottom. Appended messages are followed only
 * when the reader was at the bottom. Prepended messages do not move the reader: `scrollTop`
 * shifts by the change in offset of the previously first message.
 * @param {Element} element - The scrollable box.
 * @param {object} memory - The scroll memory, updated in place.
 * @param {Array<{sequence: number}>} messages - The shown messages, in ascending sequence.
 * @returns {void} Nothing.
 */
export function applyScroll(element, memory, messages) {
  if (messages.length === 0) {
    return;
  }

  const first = messages.at(0).sequence;
  const last = messages.at(-1).sequence;
  const initial = memory.first === null;

  if (initial || (memory.atBottom && last !== memory.last)) {
    element.scrollTop = element.scrollHeight;
  } else if (first !== memory.first) {
    element.scrollTop += offsetOf(element, memory.first) - memory.firstOffset;
  }

  Object.assign(memory, { first, last, firstOffset: offsetOf(element, first) });
  trackScroll(element, memory);
}
