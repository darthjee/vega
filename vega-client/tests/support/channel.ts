import { createServer, type ServerResponse } from 'node:http';
import { type Answer, close, listen, type Received, record } from './server.js';
import { run } from '../../src/cli.js';
import type { Delay } from '../../src/retry.js';

export const TOKEN = 'vc_made_up_token';
export const CONNECTED = '{"id":7,"lastSequence":42}';
export const POST = ['post', '7', '--author', 'bot', '--message', 'done'];
export const STORED = 'the message may or may not have been stored';

export const reply = (status: number, body = '') => (_entry: Received, response: ServerResponse) => {
  response.statusCode = status;
  response.end(body);
};
export const errorBody = (message: unknown) => JSON.stringify({ error: { code: 'X', message } });

/**
 * Starts a mock server for the suite which calls it, and runs `channel` commands against it.
 *
 * @returns {object} what the server received, the waits between retries and the runner
 */
export function mockChannel() {
  const received: Received[] = [];
  const waited: number[] = [];
  const mock: { answer: Answer } = { answer: reply(200, CONNECTED) };
  const server = createServer(record(received, (entry, response) => mock.answer(entry, response)));
  let url: string;

  const delay: Delay = async (milliseconds) => { waited.push(milliseconds); };

  const channel = async (args: string[], options: { signal?: AbortSignal; delay?: Delay } = {}) => {
    let stdout = '';
    let stderr = '';
    const code = await run(['channel', ...args], {
      env: { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: url },
      version: '9.9.9',
      stdout: (text) => { stdout += text; },
      stderr: (text) => { stderr += text; },
      delay,
      ...options,
    });

    return { code, stdout, stderr };
  };

  beforeAll(async () => { url = `http://127.0.0.1:${await listen(server)}`; });
  afterAll(() => close(server));

  beforeEach(() => {
    received.length = 0;
    waited.length = 0;
    mock.answer = reply(200, CONNECTED);
  });

  return { mock, received, waited, channel };
}
