import { isIPv4 } from 'node:net';
import { ConfigurationError } from './errors.js';

export interface Configuration {
  token: string;
  baseUrl: URL;
  timeoutSeconds: number;
}

export type Environment = Record<string, string | undefined>;

/**
 * Builds the configuration from the environment and the command line. No error message carries
 * the value of a setting: the token is secret and the URL may carry credentials.
 *
 * @param {Environment} env - environment variables
 * @param {string | undefined} baseUrlOption - value of `--base-url`, when given
 * @param {number} timeoutSeconds - limit of each request attempt
 * @returns {Configuration} the validated configuration
 * @throws {ConfigurationError} when a setting is missing or invalid
 */
export function loadConfiguration(
  env: Environment,
  baseUrlOption: string | undefined,
  timeoutSeconds: number,
): Configuration {
  const token = readToken(env.VEGA_API_TOKEN);
  const baseUrl = baseUrlOption === undefined
    ? readBaseUrl(env.VEGA_BASE_URL, 'VEGA_BASE_URL')
    : readBaseUrl(baseUrlOption, '--base-url');

  return { token, baseUrl, timeoutSeconds };
}

/** Whether requests to the URL send the token unencrypted over a network. */
export function isInsecure({ protocol, hostname }: URL): boolean {
  const loopback = hostname === 'localhost' || hostname === '[::1]' ||
    (isIPv4(hostname) && hostname.startsWith('127.'));

  return protocol === 'http:' && !loopback;
}

function readToken(token: string | undefined): string {
  if (!token) {
    throw new ConfigurationError('VEGA_API_TOKEN is not set');
  }
  if (/[\s\p{Cc}]/u.test(token)) {
    throw new ConfigurationError('VEGA_API_TOKEN holds whitespace or control characters');
  }
  return token;
}

function readBaseUrl(value: string | undefined, setting: string): URL {
  // With `--base-url` given, even empty, the environment is never a fallback.
  if (value === undefined || (value === '' && setting === 'VEGA_BASE_URL')) {
    throw new ConfigurationError(`${setting} is not set`);
  }

  // `URL` repairs many malformed values, so the shape is checked on the raw text first.
  const authority = /^https?:\/\/([^/\\?#]+)/i.exec(value)?.[1];
  if (authority === undefined || /[\s\p{Cc}\\]/u.test(value) || !URL.canParse(value)) {
    throw new ConfigurationError(`${setting} is not an absolute http or https URL`);
  }
  if (authority.includes('@') || /[?#]/.test(value)) {
    throw new ConfigurationError(`${setting} must not hold user information, a query or a fragment`);
  }
  return new URL(value);
}
