/** Outcomes of copying the secret. */
export const COPY_STATUS = Object.freeze({ COPIED: 'copied', FAILED: 'failed' });

/**
 * Copy the secret to the clipboard.
 *
 * @param {string} secret - The raw token.
 * @param {{writeText: Function}} [clipboard] - The clipboard; unavailable in some browsers or
 *   on insecure origins.
 * @returns {Promise<string>} One of {@link COPY_STATUS}.
 */
export default async function copySecret(secret, clipboard = globalThis.navigator?.clipboard) {
  try {
    await clipboard.writeText(secret);
    return COPY_STATUS.COPIED;
  } catch {
    return COPY_STATUS.FAILED;
  }
}
