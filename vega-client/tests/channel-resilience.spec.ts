import type { ServerResponse } from 'node:http';
import { CONNECTED, mockChannel, POST, reply, STORED } from './support/channel.js';
import type { Received } from './support/server.js';

describe('channel operations under failure', () => {
  const { mock, received, waited, channel } = mockChannel();

  describe('retries', () => {
    it.each([502, 503, 504])('retries a read twice on %d', async (status) => {
      mock.answer = reply(status);

      await expect(channel(['read', '7'])).resolves.toMatchObject({ code: 6, stdout: '' });
      expect(received).toHaveLength(3);
      expect(waited).toEqual([1000, 2000]);
    });

    it('stops at the first success', async () => {
      mock.answer = (entry, response) => reply(received.length > 1 ? 200 : 503, CONNECTED)(entry, response);

      await expect(channel(['connect', '7'])).resolves.toMatchObject({ code: 0 });
      expect(received).toHaveLength(2);
    });

    it.each([
      ['a dropped connection', (_entry: Received, response: ServerResponse) => response.destroy()],
      ['a connection dropped mid-body', (_entry: Received, response: ServerResponse) => {
        response.writeHead(200, { 'Content-Length': '100' });
        response.write('{', () => response.destroy());
      }],
    ])('retries on %s and exits 7', async (_case, behavior) => {
      mock.answer = behavior;

      const result = await channel(['connect', '7']);

      expect(result).toMatchObject({ code: 7, stdout: '' });
      expect(result.stderr).toMatch(/^vega-client: network failure: request failed/);
      expect(received).toHaveLength(3);
    });

    it('bounds each attempt by the timeout, up to the last byte', async () => {
      mock.answer = (_entry, response) => {
        response.write('{');
        const trickle = setInterval(() => response.write(' '), 100);
        response.on('close', () => clearInterval(trickle));
      };

      await expect(channel(['--timeout=1', 'connect', '7'])).resolves.toEqual({
        code: 7,
        stdout: '',
        stderr: 'vega-client: network failure: request failed (ETIMEDOUT)\n',
      });
      expect(received).toHaveLength(3);
    }, 20_000);

    it.each([
      [reply(503), 6],
      [reply(200, ''), 8],
      [(_entry: Received, response: ServerResponse) => response.destroy(), 7],
    ])('sends a post exactly once and reports it as ambiguous (%#)', async (behavior, code) => {
      mock.answer = behavior;

      const result = await channel(POST);

      expect(result).toMatchObject({ code, stdout: '' });
      expect(result.stderr).toContain(STORED);
      expect(received).toHaveLength(1);
    });

    it('does not call a refused post ambiguous', async () => {
      mock.answer = reply(400);

      const result = await channel(POST);

      expect(result.code).toBe(5);
      expect(result.stderr).not.toContain(STORED);
    });
  });

  describe('interruption', () => {
    const interruptedBy = async (args: string[], reason: string) => {
      const controller = new AbortController();
      mock.answer = () => controller.abort(reason);

      return channel(args, { signal: controller.signal });
    };

    it.each([['SIGINT', 130], ['SIGTERM', 143]])('exits on %s with %d', async (reason, code) => {
      await expect(interruptedBy(['connect', '7'], reason))
        .resolves.toEqual({ code, stdout: '', stderr: 'vega-client: interrupted\n' });
      expect(received).toHaveLength(1);
    });

    it('reports an interrupted post as ambiguous', async () => {
      await expect(interruptedBy(POST, 'SIGINT')).resolves.toEqual({
        code: 130,
        stdout: '',
        stderr: `vega-client: interrupted; ${STORED}\n`,
      });
    });

    it('ends a pending retry at once', async () => {
      const controller = new AbortController();
      mock.answer = (entry, response) => {
        reply(503)(entry, response);
        setTimeout(() => controller.abort('SIGTERM'), 100);
      };

      await expect(channel(['read', '7'], { signal: controller.signal, delay: undefined }))
        .resolves.toMatchObject({ code: 143, stdout: '' });
      expect(received).toHaveLength(1);
    });

    it('sends nothing when already interrupted', async () => {
      await expect(channel(['connect', '7'], { signal: AbortSignal.abort('SIGINT') }))
        .resolves.toMatchObject({ code: 130 });
      expect(received).toEqual([]);
    });
  });
});
