import type { ServerResponse } from 'node:http';
import { CONNECTED, errorBody, mockChannel, POST, reply, TOKEN } from './support/channel.js';
import type { Received } from './support/server.js';

describe('channel operations', () => {
  const { mock, received, channel } = mockChannel();

  describe('requests', () => {
    it.each([
      [['connect', '7'], 'GET', '/channels/7.json', ''],
      [POST, 'POST', '/channels/7/messages.json', '{"author":"bot","content":"done"}'],
      [['read', '007'], 'GET', '/channels/007/messages.json', ''],
      [['read', '7', '--after', '42'], 'GET', '/channels/7/messages.json?after=42', ''],
      [['read', '7', '--limit=5'], 'GET', '/channels/7/messages.json?limit=5', ''],
      [
        ['read', '7', '--after', '99999999999999999999', '--limit', '0'],
        'GET',
        '/channels/7/messages.json?after=99999999999999999999&limit=0',
        '',
      ],
    ])('sends %j', async (args, method, path, body) => {
      await channel(args);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({ method, url: path, body });
      expect(received[0].headers.authorization).toBe(`Bearer ${TOKEN}`);
    });

    it.each([
      [['connect', '7a']],
      [['connect', '+7']],
      [['connect', '../7']],
      [['connect', '']],
      [['read', '7', '--after=']],
      [['read', '7', '--after=-1']],
      [['read', '7', '--limit', '1.5']],
      [['read', '7', '--limit', '1&after=2']],
    ])('refuses %j without a request', async (args) => {
      const result = await channel(args);

      expect(result).toMatchObject({ code: 2, stdout: '' });
      expect(result.stderr).toContain('must be made of digits only');
      expect(received).toEqual([]);
    });
  });

  describe('success', () => {
    it.each([
      [['connect', '7'], '{"id":7,"lastSequence":42,"extra":{"a":1}}'],
      [POST, '{"sequence":1,"createdAt":"now"}'],
      [['read', '7'], '{"messages":[],"nextCursor":0,"hasMore":false}'],
    ])('prints the body of %j as received', async (args, body) => {
      mock.answer = reply(201, `  ${body}\n\n`);

      await expect(channel(args)).resolves.toEqual({ code: 0, stdout: `${body}\n`, stderr: '' });
    });

    it('redacts an echoed token', async () => {
      mock.answer = reply(200, `{"id":"${TOKEN}","lastSequence":1}`);

      await expect(channel(['connect', '7'])).resolves
        .toMatchObject({ code: 0, stdout: '{"id":"[REDACTED]","lastSequence":1}\n' });
    });

    it('redacts a token written with JSON escapes', async () => {
      mock.answer = reply(200, `{"id":"\\u0076${TOKEN.slice(1)}", "lastSequence":1}`);

      await expect(channel(['connect', '7'])).resolves
        .toMatchObject({ code: 0, stdout: '{"id":"[REDACTED]", "lastSequence":1}\n' });
    });
  });

  describe('unsafe text in a success body', () => {
    it('redacts an escaped token hidden by a repeated key', async () => {
      const hidden = `\\u0076${TOKEN.slice(1)}`;
      mock.answer = reply(200, `{"id":1,"x":"${hidden}","x":"","lastSequence":1}`);

      await expect(channel(['connect', '7'])).resolves
        .toMatchObject({ code: 0, stdout: '{"id":1,"x":"[REDACTED]","x":"","lastSequence":1}\n' });
    });

    it('writes terminal control and format characters as escapes', async () => {
      const content = 'a\u009b\u202e\u2028\u007f\u{e0001}b';
      mock.answer = reply(200, JSON.stringify({ id: content, lastSequence: 1 }, null, 1));

      const { code, stdout } = await channel(['connect', '7']);

      expect(code).toBe(0);
      expect(stdout).toContain('a\\u009b\\u202e\\u2028\\u007f\\udb40\\udc01b');
      expect(JSON.parse(stdout)).toEqual({ id: content, lastSequence: 1 });
    });
  });

  describe('invalid responses', () => {
    it.each([
      [200, ''],
      [204, ''],
      [200, 'nope'],
      [200, '[]'],
      [200, 'null'],
      [200, '{"id":7}'],
      [302, CONNECTED],
      [600, CONNECTED],
    ])('exits 8 on %d with %j, without retrying', async (status, body) => {
      mock.answer = reply(status, body);

      const result = await channel(['connect', '7']);

      expect(result).toMatchObject({ code: 8, stdout: '' });
      expect(result.stderr).toMatch(/^vega-client: invalid response \(\d+\): /);
      expect(result.stderr).not.toContain('lastSequence');
      expect(received).toHaveLength(1);
    });

    it('exits 8 on a body that is not UTF-8', async () => {
      mock.answer = (_entry: Received, response: ServerResponse) => response.end(
        Buffer.concat([Buffer.from('{"id":"'), Buffer.from([0xff]), Buffer.from('","lastSequence":1}')]),
      );

      await expect(channel(['connect', '7'])).resolves.toMatchObject({ code: 8, stdout: '' });
    });

    it.each([200, 404, 503])('exits 8 on an oversized %d body', async (status) => {
      mock.answer = reply(status, 'x'.repeat(10 * 1024 * 1024 + 1));

      await expect(channel(['connect', '7'])).resolves.toEqual({
        code: 8,
        stdout: '',
        stderr: 'vega-client: invalid response: body over the size limit\n',
      });
      expect(received).toHaveLength(1);
    });

    it('accepts a body of exactly 10 MiB', async () => {
      mock.answer = reply(200, CONNECTED.padEnd(10 * 1024 * 1024, ' '));

      await expect(channel(['connect', '7'])).resolves
        .toMatchObject({ code: 0, stdout: `${CONNECTED}\n` });
    });
  });

  describe('refusals', () => {
    it.each([
      [401, 3, 'authentication failed'],
      [403, 4, 'not found or not allowed'],
      [404, 4, 'not found or not allowed'],
      [400, 5, 'request rejected'],
      [429, 5, 'request rejected'],
      [500, 6, 'server error'],
    ])('exits on %d with %d', async (status, code, label) => {
      mock.answer = reply(status, errorBody('Invalid or expired access token'));

      await expect(channel(['connect', '7'])).resolves.toEqual({
        code,
        stdout: '',
        stderr: `vega-client: ${label} (${status}): Invalid or expired access token\n`,
      });
      expect(received).toHaveLength(1);
    });

    it.each(['', '<html>secret page</html>', errorBody(['a']), '{"message":"top level"}'])(
      'shows nothing of the body %j',
      async (body) => {
        mock.answer = reply(404, body);

        await expect(channel(['connect', '7'])).resolves.toEqual({
          code: 4,
          stdout: '',
          stderr: 'vega-client: not found or not allowed (404)\n',
        });
      },
    );

    it.each([
      TOKEN,
      `${TOKEN.slice(0, 4)}\u0000${TOKEN.slice(4)}`,
      `${TOKEN.slice(0, 4)}\u202e${TOKEN.slice(4)}`,
    ])('redacts the server message %j', async (message) => {
      mock.answer = reply(401, errorBody(`bad\n\u001b ${message}`));

      await expect(channel(['connect', '7'])).resolves.toMatchObject({
        stderr: 'vega-client: authentication failed (401): bad [REDACTED]\n',
      });
    });
  });
});
