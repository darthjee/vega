import type { IncomingHttpHeaders } from 'node:http';

/**
 * Reads the host the browser addressed, which behind a proxy travels in
 * `X-Forwarded-Host`.
 * `Host` is used only when `X-Forwarded-Host` is absent, not when it is empty.
 * @param {IncomingHttpHeaders} headers - The raw request headers.
 * @returns {string | string[] | undefined} The browser-facing host, or
 *   `undefined` when neither header is present.
 */
export function browserHost(headers: IncomingHttpHeaders): string | string[] | undefined {
  return headers['x-forwarded-host'] ?? headers.host;
}
