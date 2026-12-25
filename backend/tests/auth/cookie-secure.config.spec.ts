import { ConfigService } from '@nestjs/config';
import { CookieSecureConfig } from '../../src/auth/cookie-secure.config.js';

describe('CookieSecureConfig', () => {
  it('reads VEGA_COOKIE_SECURE once and decides per request', () => {
    const get = jest.fn().mockReturnValue('loopback');
    const config = CookieSecureConfig.fromConfigService({ get } as unknown as ConfigService);

    expect(config.isSecure({ host: 'localhost' })).toBe(false);
    expect(config.isSecure({ host: 'example.com' })).toBe(true);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('VEGA_COOKIE_SECURE');
    expect(Object.isFrozen(config)).toBe(true);
  });
});
