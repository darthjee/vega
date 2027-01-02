import { createServer } from 'node:http';
import type { Configuration } from '../src/configuration.js';
import { send, TransportError } from '../src/transport.js';
import { type Answer, close, listen, type Received, record } from './support/server.js';

const TOKEN = 'vc_made_up_token';

describe('send', () => {
  const received: Received[] = [];
  let answer: Answer;
  const server = createServer(record(received, (entry, response) => answer(entry, response)));
  let port: number;

  const configuration = (path = ''): Configuration => ({
    token: TOKEN,
    baseUrl: new URL(`http://127.0.0.1:${port}${path}`),
    timeoutSeconds: 30,
  });

  beforeAll(async () => { port = await listen(server); });
  afterAll(() => close(server));

  beforeEach(() => {
    received.length = 0;
    answer = (_entry, response) => response.end('{"id":7}');
  });

  it('sends the Bearer token and no cookie', async () => {
    answer = (_entry, response) => {
      response.setHeader('Set-Cookie', 'session=1');
      response.end('{}');
    };

    await send(configuration(), { method: 'GET', path: '/channels/7.json' });
    await send(configuration(), { method: 'GET', path: '/channels/7.json' });

    for (const { headers } of received) {
      expect(headers.authorization).toBe(`Bearer ${TOKEN}`);
      expect(headers.cookie).toBeUndefined();
    }
    expect(received).toHaveLength(2);
  });

  it('returns the status and the body', async () => {
    await expect(send(configuration(), { method: 'GET', path: '/channels/7.json' }))
      .resolves.toEqual({ status: 200, body: '{"id":7}' });
  });

  it.each(['/vega', '/vega/'])('keeps the path prefix %s', async (prefix) => {
    await send(configuration(prefix), { method: 'GET', path: '/channels/7.json?after=1' });

    expect(received[0].url).toBe('/vega/channels/7.json?after=1');
  });

  it('sends a JSON body', async () => {
    await send(configuration(), { method: 'POST', path: '/x', body: { content: 'done' } });

    expect(received[0]).toMatchObject({ method: 'POST', body: '{"content":"done"}' });
    expect(received[0].headers['content-type']).toBe('application/json');
  });

  it('redacts a token the server echoes', async () => {
    answer = (_entry, response) => {
      response.statusCode = 401;
      response.end(`{"message":"bad token ${TOKEN}"}`);
    };

    await expect(send(configuration(), { method: 'GET', path: '/x' }))
      .resolves.toEqual({ status: 401, body: '{"message":"bad token [REDACTED]"}' });
  });

  it.each([301, 302, 307, 308])('does not follow a %d redirect', async (status) => {
    answer = (_entry, response) => {
      response.writeHead(status, { Location: '/elsewhere' });
      response.end();
    };

    await expect(send(configuration(), { method: 'GET', path: '/x' }))
      .resolves.toMatchObject({ status });
    expect(received).toHaveLength(1);
  });

  it.each([
    ['a dropped connection', TOKEN],
    ['a token no header can hold', `${TOKEN}\u2603`],
  ])('fails on %s without naming the token or the URL', async (_case, token) => {
    answer = (_entry, response) => response.destroy();

    const failure = send({ ...configuration(), token }, { method: 'GET', path: '/x' });

    await expect(failure).rejects.toThrow(TransportError);
    await expect(failure).rejects.not.toThrow(/made_up|127\.0\.0\.1/);
  });
});
