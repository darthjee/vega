import type { IncomingHttpHeaders } from 'node:http';
import { ConfigService } from '@nestjs/config';
import { isCookieSecure } from './cookie-secure.js';

// Env var choosing when the session cookie carries `Secure` (see `isCookieSecure`).
const COOKIE_SECURE_VAR = 'VEGA_COOKIE_SECURE';

/**
 * Immutable session-cookie `Secure` configuration, resolved once at boot from
 * `VEGA_COOKIE_SECURE`. The only reader of that env var, provided to the Auth
 * module by a factory. The answer itself is per request.
 */
export class CookieSecureConfig {
  readonly #setting: string | undefined;

  /**
   * @param {string | undefined} setting - The `VEGA_COOKIE_SECURE` value.
   */
  constructor(setting: string | undefined) {
    this.#setting = setting;
    Object.freeze(this);
  }

  /**
   * Builds the config from `ConfigService`. Called once, by the Auth module's factory provider.
   * @param {ConfigService} configService - Supplies `VEGA_COOKIE_SECURE`.
   * @returns {CookieSecureConfig} The frozen config.
   */
  static fromConfigService(configService: ConfigService): CookieSecureConfig {
    return new CookieSecureConfig(configService.get<string>(COOKIE_SECURE_VAR));
  }

  /**
   * @param {IncomingHttpHeaders} headers - The raw request headers.
   * @returns {boolean} Whether the cookie set or cleared for this request is `Secure`.
   */
  isSecure(headers: IncomingHttpHeaders): boolean {
    return isCookieSecure(this.#setting, headers);
  }
}
