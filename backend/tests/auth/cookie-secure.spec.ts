import { isCookieSecure } from '../../src/auth/cookie-secure.js';

describe('isCookieSecure', () => {
  const loopback = { host: 'localhost:3000' };
  const lan = { host: '192.168.0.10:3000' };

  it.each([undefined, 'true', '', 'FALSE', 'Loopback', ' false', 'loopback ', 'no'])(
    'is Secure for the setting %j',
    (setting) => {
      expect(isCookieSecure(setting, loopback)).toBe(true);
    },
  );

  it.each([loopback, lan, {}])('is never Secure for "false" (%j)', (headers) => {
    expect(isCookieSecure('false', headers)).toBe(false);
  });

  it.each([
    'localhost',
    'LOCALHOST',
    'LocalHost:3000',
    'localhost:65535',
    '127.0.0.1',
    '127.0.0.1:3000',
    '127.255.255.255',
    '127.1.20.249:80',
    '[::1]',
    '[::1]:3000',
  ])('is not Secure on the loopback host %j', (host) => {
    expect(isCookieSecure('loopback', { host })).toBe(false);
  });

  it.each([
    '',
    '192.168.0.10',
    '192.168.0.10:3000',
    'example.com',
    '127.0.0.1.evil.test',
    'localhost.evil.test',
    'localhost.',
    'localhost, example.com',
    'example.com,localhost',
    'localhost:',
    'localhost:abc',
    'localhost:65536',
    'localhost:80:80',
    ' localhost',
    '::1',
    '[0:0:0:0:0:0:0:1]',
    '[::2]',
    '127.0.0.256',
    '127.0.0.01',
    '127.00.0.1',
    '127.0.1',
    '128.0.0.1',
    'localhost/path',
    'user@localhost',
  ])('is Secure on the non-loopback host %j', (host) => {
    expect(isCookieSecure('loopback', { host })).toBe(true);
  });

  it('is Secure without any host', () => {
    expect(isCookieSecure('loopback', {})).toBe(true);
  });

  describe('X-Forwarded-Host', () => {
    it('wins over Host', () => {
      expect(isCookieSecure('loopback', { host: 'app:8080', 'x-forwarded-host': 'localhost:3000' })).toBe(false);
      expect(isCookieSecure('loopback', { host: 'localhost', 'x-forwarded-host': 'example.com' })).toBe(true);
    });

    it.each(['', 'localhost, localhost', ['localhost', 'localhost']])(
      'does not fall back to Host when it is %j',
      (forwarded) => {
        expect(isCookieSecure('loopback', { host: 'localhost', 'x-forwarded-host': forwarded })).toBe(true);
      },
    );
  });

  describe('X-Forwarded-Proto', () => {
    it.each(['https', 'HTTPS', 'http, https', ' Https ,http', ['http', 'https']])('is Secure for %j', (proto) => {
      expect(isCookieSecure('loopback', { ...loopback, 'x-forwarded-proto': proto })).toBe(true);
    });

    it.each(['http', '', 'httpss', 'http, ws'])('is not Secure on loopback for %j', (proto) => {
      expect(isCookieSecure('loopback', { ...loopback, 'x-forwarded-proto': proto })).toBe(false);
    });

    it('never removes Secure from a non-loopback host', () => {
      expect(isCookieSecure('loopback', { ...lan, 'x-forwarded-proto': 'http' })).toBe(true);
    });
  });
});
