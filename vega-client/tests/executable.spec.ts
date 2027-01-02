import { type ChildProcess, execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer, type Server } from 'node:https';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { type Certificates, makeCertificates } from './support/certificates.js';
import { type Answer, close, listen, type Received, record } from './support/server.js';

const TOKEN = 'vc_made_up_token';
const ROOT = resolve(__dirname, '..');
const DIST = join(ROOT, 'dist');

jest.setTimeout(60_000);

/** Runs the built code in a fresh Node.js process, where start-up variables take effect. */
function node(args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((done) => {
    execFile(
      process.execPath,
      args,
      { env: { PATH: process.env.PATH, ...env } },
      (error, stdout, stderr) => {
        done({ code: error ? Number(error.code) : 0, stdout, stderr });
      },
    );
  });
}

beforeAll(() => {
  execFileSync(
    process.execPath,
    [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'],
    { cwd: ROOT },
  );
});

/** Runs the built executable against a mocked server given by `VEGA_BASE_URL`. */
async function against(answer: Answer, args: string[]) {
  const received: Received[] = [];
  const server = createHttpServer(record(received, answer));
  const result = await node([join(DIST, 'main.js'), ...args], {
    VEGA_API_TOKEN: TOKEN,
    VEGA_BASE_URL: `http://127.0.0.1:${await listen(server)}`,
  });
  await close(server);

  return { result, received };
}

describe('the built executable', () => {
  const main = join(DIST, 'main.js');

  it('prints the version of package.json', async () => {
    const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

    await expect(node([main, '--version']))
      .resolves.toEqual({ code: 0, stdout: `${version}\n`, stderr: '' });
  });

  it('exits 2 on a usage error', async () => {
    await expect(node([main, 'nope'])).resolves.toMatchObject({ code: 2, stdout: '' });
  });

  it('sends no request for an invalid or misconfigured command', async () => {
    const received: Received[] = [];
    const server = createHttpServer(record(received, (_entry, response) => response.end()));
    const env = {
      VEGA_API_TOKEN: TOKEN,
      VEGA_BASE_URL: `http://127.0.0.1:${await listen(server)}`,
    };

    await node([main, 'channel', 'connect', 'seven'], env);
    await node([main, 'channel', 'connect'], env);
    await node([main, 'channel', 'connect', '7', '--base-url='], env);
    await close(server);

    expect(received).toEqual([]);
  });

  it.each([
    [['connect', '7'], 'GET /channels/7.json', '{"id":7,"lastSequence":0}'],
    [['post', '7', '--author', 'bot', '--message', 'done'], 'POST /channels/7/messages.json', '{"sequence":1}'],
    [
      ['read', '7', '--after', '0', '--limit', '5'],
      'GET /channels/7/messages.json?after=0&limit=5',
      '{"messages":[],"nextCursor":0,"hasMore":false}',
    ],
  ])('runs channel %j end to end', async (args, expected, body) => {
    const { result, received } = await against(
      (_entry, response) => response.end(body),
      ['channel', ...args],
    );

    expect(result).toEqual({ code: 0, stdout: `${body}\n`, stderr: '' });
    expect(received.map(({ method, url }) => `${method} ${url}`)).toEqual([expected]);
  });

  it.each([
    [['--help'], 'Usage: vega-client [global options] <group>'],
    [['channel', 'post', '--help'], 'Usage: vega-client [global options] channel post <channel-id>'],
  ])('shows the usage of %j with no configuration', async (args, usage) => {
    const result = await node([main, ...args]);

    expect(result).toMatchObject({ code: 0, stderr: '' });
    expect(result.stdout.startsWith(usage)).toBe(true);
  });

  it('sends the request to --base-url instead of VEGA_BASE_URL', async () => {
    const received: Received[] = [];
    const ignored: Received[] = [];
    const body = '{"id":7,"lastSequence":0}';
    const server = createHttpServer(record(received, (_entry, response) => response.end(body)));
    const other = createHttpServer(record(ignored, (_entry, response) => response.end(body)));
    const env = {
      VEGA_API_TOKEN: TOKEN,
      VEGA_BASE_URL: `http://127.0.0.1:${await listen(other)}`,
    };
    const url = `http://127.0.0.1:${await listen(server)}`;

    const result = await node([main, 'channel', 'connect', '7', '--base-url', url], env);
    await close(server);
    await close(other);

    expect(result).toEqual({ code: 0, stdout: `${body}\n`, stderr: '' });
    expect(received).toHaveLength(1);
    expect(ignored).toEqual([]);
  });

  it('gives up an attempt after --timeout and tries the read again', async () => {
    const body = '{"messages":[],"nextCursor":0,"hasMore":false}';
    let attempts = 0;
    const started = Date.now();

    const { result, received } = await against((_entry, response) => {
      attempts += 1;
      if (attempts > 1) {
        response.end(body);
      }
    }, ['channel', 'read', '7', '--timeout', '1']);

    expect(result).toEqual({ code: 0, stdout: `${body}\n`, stderr: '' });
    expect(received).toHaveLength(2);
    // Far below the default limit of 30 seconds.
    expect(Date.now() - started).toBeLessThan(15_000);
  });

  it('posts a message starting with - given as --message=value', async () => {
    const body = '{"sequence":1}';

    const { result, received } = await against(
      (_entry, response) => response.end(body),
      ['channel', 'post', '7', '--author', 'bot', '--message=- done'],
    );

    expect(result).toEqual({ code: 0, stdout: `${body}\n`, stderr: '' });
    expect(received.map((entry) => JSON.parse(entry.body)))
      .toEqual([{ author: 'bot', content: '- done' }]);
  });

  it('exits 3 on a read answered 401', async () => {
    const { result, received } = await against((_entry, response) => {
      response.statusCode = 401;
      response.end('{"error":{"code":"UNAUTHORIZED","message":"Invalid or expired access token"}}');
    }, ['channel', 'read', '7']);

    expect(result).toEqual({
      code: 3,
      stdout: '',
      stderr: 'vega-client: authentication failed (401): Invalid or expired access token\n',
    });
    expect(received).toHaveLength(1);
  });

  it.each([
    ['SIGINT', 130, 'in flight'],
    ['SIGTERM', 143, 'in flight'],
    ['SIGINT', 130, 'waiting to retry'],
  ] as const)('exits on %s with %d while %s', async (signal, code, state) => {
    let answered = () => {};
    const arrived = new Promise<void>((done) => { answered = done; });
    const received: Received[] = [];
    const server = createHttpServer(record(received, (_entry, response) => {
      if (state === 'waiting to retry') {
        response.statusCode = 503;
        response.end(() => setTimeout(answered, 200));
      } else {
        answered();
      }
    }));
    const env = {
      PATH: process.env.PATH,
      VEGA_API_TOKEN: TOKEN,
      VEGA_BASE_URL: `http://127.0.0.1:${await listen(server)}`,
    };

    let child: ChildProcess | undefined;
    const result = new Promise((done) => {
      child = execFile(process.execPath, [main, 'channel', 'connect', '7'], { env }, (error, stdout, stderr) => {
        done({ code: error?.code, stdout, stderr });
      });
    });
    await arrived;
    child?.kill(signal);

    await expect(result).resolves.toEqual({ code, stdout: '', stderr: 'vega-client: interrupted\n' });
    await close(server);
    expect(received).toHaveLength(1);
  });
});

describe('the transport in a fresh process', () => {
  const received: Received[] = [];
  let directory: string;
  let certificates: Certificates;
  let server: Server;
  let url: string;

  const script = `
    const { send } = await import(${JSON.stringify(join(DIST, 'transport.js'))});
    const configuration = {
      token: '${TOKEN}', baseUrl: new URL(process.argv[1]), timeoutSeconds: 30,
    };
    try {
      const { status } = await send(configuration, { method: 'GET', path: '/x' });
      console.log(status);
    } catch (error) {
      console.log(error.message);
    }
  `;
  const request = async (target: string, env: Record<string, string> = {}) =>
    (await node(['--input-type=module', '-e', script, target], env)).stdout.trim();

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'vega-client-'));
    certificates = makeCertificates(directory);
    server = createHttpsServer(
      { key: certificates.key, cert: certificates.cert },
      record(received, (_entry, response) => response.end('{}')),
    );
    url = `https://localhost:${await listen(server)}`;
  });

  beforeEach(() => { received.length = 0; });

  afterAll(async () => {
    await close(server);
    rmSync(directory, { recursive: true, force: true });
  });

  it.each([
    ['by default', {}],
    ['with NODE_TLS_REJECT_UNAUTHORIZED=0', { NODE_TLS_REJECT_UNAUTHORIZED: '0' }],
  ])('refuses an untrusted certificate %s', async (_case, env) => {
    await expect(request(url, env as Record<string, string>))
      .resolves.toMatch(/^request failed \(.*(CERT|SIGNATURE).*\)$/);
    expect(received).toEqual([]);
  });

  it('accepts an authority given in NODE_EXTRA_CA_CERTS', async () => {
    await expect(request(url, { NODE_EXTRA_CA_CERTS: certificates.caFile })).resolves.toBe('200');
    expect(received).toHaveLength(1);
  });

  it.each([
    ['http', 'HTTP_PROXY'],
    ['https', 'HTTPS_PROXY'],
  ])('does not use a proxy for %s', async (protocol, variable) => {
    const proxied: string[] = [];
    const proxy = createHttpServer((incoming, response) => {
      proxied.push(incoming.url ?? '');
      response.end();
    });
    proxy.on('connect', (incoming, socket) => {
      proxied.push(incoming.url ?? '');
      socket.destroy();
    });
    const proxyUrl = `http://127.0.0.1:${await listen(proxy)}`;
    const target = createHttpServer((_incoming, response) => response.end());
    const address = protocol === 'https' ? url : `http://127.0.0.1:${await listen(target)}`;

    const status = await request(address, {
      [variable]: proxyUrl,
      [variable.toLowerCase()]: proxyUrl,
      NODE_USE_ENV_PROXY: '1',
      NODE_EXTRA_CA_CERTS: certificates.caFile,
    });
    await close(proxy);
    if (target.listening) {
      await close(target);
    }

    expect(status).toBe('200');
    expect(proxied).toEqual([]);
  });
});
