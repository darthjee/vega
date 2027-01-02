import { run } from '../src/cli.js';
import type { Environment } from '../src/configuration.js';

const TOKEN = 'vc_made_up_token';

describe('run', () => {
  const invoke = (line: string, env: Environment = {}) => {
    let stdout = '';
    let stderr = '';
    const code = run(line.split(' ').filter(Boolean), {
      env,
      version: '9.9.9',
      stdout: (text) => { stdout += text; },
      stderr: (text) => { stderr += text; },
    });

    return { code, stdout, stderr };
  };
  const configured = { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: 'https://vega.example.com' };

  it.each(['--help', 'channel --help', 'channel post --help'])(
    'prints usage with no configuration for "%s"',
    (line) => {
      const result = invoke(line);

      expect(result).toMatchObject({ code: 0, stderr: '' });
      expect(result.stdout).toContain('Usage: vega-client');
    },
  );

  it('prints the version with no configuration', () => {
    expect(invoke('--version')).toEqual({ code: 0, stdout: '9.9.9\n', stderr: '' });
  });

  it('reports a valid command as not implemented', () => {
    expect(invoke('channel connect 7', configured)).toEqual({
      code: 1,
      stdout: '',
      stderr: 'vega-client: channel connect is not implemented yet\n',
    });
  });

  it('checks usage before configuration', () => {
    expect(invoke('channel connect')).toEqual({
      code: 2,
      stdout: '',
      stderr: 'vega-client: missing argument <channel-id>\n',
    });
  });

  it('reports a configuration error', () => {
    expect(invoke('channel connect 7')).toEqual({
      code: 2,
      stdout: '',
      stderr: 'vega-client: VEGA_API_TOKEN is not set\n',
    });
  });

  it('warns about plain http to a remote host', () => {
    const result = invoke('--base-url http://vega.example.com channel connect 7', configured);

    expect(result.code).toBe(1);
    expect(result.stderr.split('\n')).toEqual([
      'vega-client: warning: plain http sends the token unencrypted',
      'vega-client: channel connect is not implemented yet',
      '',
    ]);
  });

  it.each(['http://localhost:3000', 'http://127.9.9.9', 'http://[::1]'])(
    'does not warn about %s',
    (url) => {
      expect(invoke(`--base-url ${url} channel connect 7`, configured).stderr)
        .not.toContain('warning');
    },
  );

  it('never prints the token or the server URL', () => {
    const env = { VEGA_API_TOKEN: TOKEN, VEGA_BASE_URL: 'http://user:pass@vega.example.com' };
    const lines = [TOKEN, `channel connect 7 --${TOKEN}`, 'channel connect 7'];

    for (const line of lines) {
      const { stdout, stderr } = invoke(line, env);

      expect(stdout + stderr).not.toContain(TOKEN);
      expect(stdout + stderr).not.toContain('user:pass');
    }
  });

  it('redacts an unexpected error and prints no stack trace', () => {
    let stderr = '';
    const code = run(['--version'], {
      env: configured,
      version: '9.9.9',
      stdout: () => { throw new Error(`broke with ${TOKEN}`); },
      stderr: (text) => { stderr += text; },
    });

    expect(code).toBe(1);
    expect(stderr).toBe('vega-client: unexpected error: broke with [REDACTED]\n');
  });
});
