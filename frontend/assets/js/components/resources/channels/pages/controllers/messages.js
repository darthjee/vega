/** Number of messages read per history page. */
export const HISTORY_PAGE_SIZE = 50;

/**
 * Merge two lists of messages, keyed by sequence.
 *
 * @description A sequence present in both lists appears once. History and live feed both use it,
 * so overlapping reads never duplicate a message.
 * @param {Array<object>|null} current - The shown messages.
 * @param {Array<object>} incoming - The messages just read.
 * @returns {Array<object>} A new list, in ascending sequence.
 */
export function mergeMessages(current, incoming) {
  const bySequence = new Map(
    [...(current ?? []), ...incoming].map((message) => [message.sequence, message]),
  );

  return [...bySequence.values()].sort((first, second) => first.sequence - second.sequence);
}
