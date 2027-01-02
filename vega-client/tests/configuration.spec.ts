import { isInsecure, loadConfiguration } from '../src/configuration.js';
import { ConfigurationError } from '../src/errors.js';
import { redact } from '../src/redact.js';

const TOKEN = 'vc_made_up_token';
const URL_VALUE = 'https://vega.example.com/prefix/';

describe('loadConfiguration', () => {
  const env = { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: URL_VALUE };

  it('reads the token and the URL from the environment', () => {
    const configuration = loadConfiguration(env, undefined, 30);

    expect(configuration).toMatchObject({ token: TOKEN, timeoutSeconds: 30 });
    expect(configuration.baseUrl.href).toBe(URL_VALUE);
  });

  it('prefers --base-url, even with an invalid environment value', () => {
    const broken = { ...env, VEGA_BASE_URL: 'nope' };

    expect(loadConfiguration(broken, 'http://localhost:1', 30).baseUrl.port).toBe('1');
  });

  it.each([undefined, '', 'a b', 'a\tb', 'a\n', 'a\u0007'])('rejects the token %j', (token) => {
    expect(() => loadConfiguration({ ...env, VEGA_API_TOKEN: token }, undefined, 30))
      .toThrow(/VEGA_API_TOKEN/);
  });

  const invalid = [
    '',
    'vega.example.com',
    '/path',
    'ftp://vega.example.com',
    'http:vega.example.com',
    'http:///path',
    'http://',
    'http://host:port',
    ' http://vega.example.com',
    'http:\\\\vega.example.com',
    'http://user@vega.example.com',
    'http://user:pass@vega.example.com',
    'http://@vega.example.com',
    'http://vega.example.com?a=1',
    'http://vega.example.com?',
    'http://vega.example.com#a',
  ];

  it.each([undefined, ...invalid])('rejects the VEGA_BASE_URL %j', (value) => {
    expect(() => loadConfiguration({ ...env, VEGA_BASE_URL: value }, undefined, 30))
      .toThrow(ConfigurationError);
  });

  it.each(invalid)('rejects --base-url %j without falling back', (value) => {
    expect(() => loadConfiguration(env, value, 30)).toThrow(/--base-url/);
  });

  it('does not repeat the URL in its messages', () => {
    expect(() => loadConfiguration(env, 'http://user:hunter2@host', 30)).not.toThrow(/hunter2/);
  });
});

describe('isInsecure', () => {
  it.each(['http://vega.example.com', 'http://10.0.0.1', 'http://127.example.com', 'http://[::2]'])(
    'is true for %s',
    (url) => {
      expect(isInsecure(new URL(url))).toBe(true);
    },
  );

  it.each([
    'https://vega.example.com',
    'http://localhost',
    'http://LOCALHOST:8',
    'http://127.0.0.1',
    'http://127.255.0.1',
    'http://[::1]:8',
  ])('is false for %s', (url) => {
    expect(isInsecure(new URL(url))).toBe(false);
  });
});

describe('redact', () => {
  it('replaces every occurrence, also escaped as in JSON', () => {
    const secret = 'a"b/c';
    const json = JSON.stringify({ echo: secret });

    expect(redact(`${secret} ${secret}`, secret)).toBe('[REDACTED] [REDACTED]');
    expect(redact(json, secret)).toBe('{"echo":"[REDACTED]"}');
    expect(redact(json.replaceAll('/', '\\/'), secret)).toBe('{"echo":"[REDACTED]"}');
  });

  it('leaves the text alone without a secret', () => {
    expect(redact('text', undefined, '')).toBe('text');
  });
});
