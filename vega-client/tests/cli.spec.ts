import { run } from '../src/cli.js';
import type { Environment } from '../src/configuration.js';

const TOKEN = 'vc_made_up_token';

describe('run', () => {
  const invoke = async (line: string, env: Environment = {}) => {
    let stdout = '';
    let stderr = '';
    const code = await run(line.split(' ').filter(Boolean), {
      env,
      version: '9.9.9',
      stdout: (text) => { stdout += text; },
      stderr: (text) => { stderr += text; },
    });

    return { code, stdout, stderr };
  };
  // Nothing listens there: a request fails at once.
  const configured = { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: 'http://127.0.0.1:1' };

  it.each(['--help', 'channel --help', 'channel post --help'])(
    'prints usage with no configuration for "%s"',
    async (line) => {
      const result = await invoke(line);

      expect(result).toMatchObject({ code: 0, stderr: '' });
      expect(result.stdout).toContain('Usage: vega-client');
    },
  );

  it('prints the version with no configuration', async () => {
    await expect(invoke('--version')).resolves.toEqual({ code: 0, stdout: '9.9.9\n', stderr: '' });
  });

  it('checks usage before configuration', async () => {
    await expect(invoke('channel connect')).resolves.toEqual({
      code: 2,
      stdout: '',
      stderr: 'vega-client: missing argument <channel-id>\n',
    });
  });

  it('reports a configuration error', async () => {
    await expect(invoke('channel connect 7')).resolves.toEqual({
      code: 2,
      stdout: '',
      stderr: 'vega-client: VEGA_API_TOKEN is not set\n',
    });
  });

  it('warns about plain http to a remote host', async () => {
    const result = await invoke('--base-url http://vega.invalid channel post 7 --author a --message b', configured);

    expect(result.stderr.split('\n')[0])
      .toBe('vega-client: warning: plain http sends the token unencrypted');
  });

  it.each(['http://localhost:1', 'http://127.9.9.9:1', 'http://[::1]:1'])(
    'does not warn about %s',
    async (url) => {
      const line = `--base-url ${url} channel post 7 --author a --message b`;

      expect((await invoke(line, configured)).stderr).not.toContain('warning');
    },
  );

  it('never prints the token or the server URL', async () => {
    const env = { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: 'http://user:pass@vega.example.com' };
    const lines = [TOKEN, `channel connect 7 --${TOKEN}`, 'channel connect 7'];

    for (const line of lines) {
      const { stdout, stderr } = await invoke(line, env);

      expect(stdout + stderr).not.toContain(TOKEN);
      expect(stdout + stderr).not.toContain('user:pass');
    }
  });

  it('redacts an unexpected error and prints no stack trace', async () => {
    let stderr = '';
    const code = await run(['--version'], {
      env: configured,
      version: '9.9.9',
      stdout: () => { throw new Error(`broke with ${TOKEN}`); },
      stderr: (text) => { stderr += text; },
    });

    expect(code).toBe(1);
    expect(stderr).toBe('vega-client: unexpected error: broke with [REDACTED]\n');
  });
});
