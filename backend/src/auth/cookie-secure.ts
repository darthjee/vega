import type { IncomingHttpHeaders } from 'node:http';

// An IPv4 octet in 0-255, without zero padding.
const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
// `localhost`, a dotted quad in 127.0.0.0/8 or `[::1]`, with an optional numeric port.
const LOOPBACK_HOST = new RegExp(`^(?:localhost|127(?:\\.${OCTET}){3}|\\[::1\\])(?::(\\d+))?$`, 'i');
const MAX_PORT = 65535;

/**
 * Decides whether the session cookie carries `Secure`, from the
 * `VEGA_COOKIE_SECURE` setting and the request's raw headers. Only the exact
 * values `false` and `loopback` can drop `Secure`; every other value keeps it.
 * @param {string | undefined} setting - The `VEGA_COOKIE_SECURE` value.
 * @param {IncomingHttpHeaders} headers - The raw request headers.
 * @returns {boolean} Whether the cookie must be `Secure`.
 */
export function isCookieSecure(setting: string | undefined, headers: IncomingHttpHeaders): boolean {
  if (setting === 'false') {
    return false;
  }

  if (setting === 'loopback') {
    return !isLoopbackHost(browserHost(headers)) || hasHttpsProto(headers);
  }

  return true;
}

// `Host` is used only when `X-Forwarded-Host` is absent, not when it is empty.
function browserHost(headers: IncomingHttpHeaders): string | string[] | undefined {
  return headers['x-forwarded-host'] ?? headers.host;
}

function isLoopbackHost(host: string | string[] | undefined): boolean {
  if (typeof host !== 'string') {
    return false;
  }

  const match = LOOPBACK_HOST.exec(host);

  return match !== null && Number(match[1] ?? 0) <= MAX_PORT;
}

function hasHttpsProto(headers: IncomingHttpHeaders): boolean {
  return String(headers['x-forwarded-proto'] ?? '')
    .split(',')
    .some((entry) => entry.trim().toLowerCase() === 'https');
}
