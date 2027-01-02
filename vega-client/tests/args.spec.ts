import { parseCommandLine } from '../src/args.js';
import { UsageError } from '../src/errors.js';

const parse = (line: string) => parseCommandLine(line.split(' ').filter(Boolean));

const operationOf = (line: string) => {
  const invocation = parse(line);

  return invocation.type === 'command' ? invocation.operation : undefined;
};

describe('parseCommandLine', () => {
  it('parses channel connect', () => {
    expect(parse('channel connect 7')).toEqual({
      type: 'command',
      operation: { kind: 'connect', channelId: '7' },
      baseUrl: undefined,
      timeoutSeconds: 30,
    });
  });

  it('parses channel post', () => {
    expect(operationOf('channel post 7 --author bot --message=done'))
      .toEqual({ kind: 'post', channelId: '7', author: 'bot', content: 'done' });
  });

  it('parses channel read with and without its options', () => {
    expect(operationOf('channel read 7 --after 42 --limit=50'))
      .toEqual({ kind: 'read', channelId: '7', after: '42', limit: '50' });
    expect(operationOf('channel read 7')).toEqual({ kind: 'read', channelId: '7' });
  });

  it('accepts global options before and after the command', () => {
    const before = parse('--base-url http://localhost --timeout=5 channel connect 7');
    const after = parse('channel connect 7 --base-url=http://localhost --timeout 5');

    expect(before).toEqual(after);
    expect(before).toMatchObject({ baseUrl: 'http://localhost', timeoutSeconds: 5 });
  });

  it('accepts a value starting with - in the = form only', () => {
    expect(operationOf('channel post 7 --author bot --message=-done'))
      .toMatchObject({ content: '-done' });
    expect(() => parse('channel post 7 --author bot --message -done')).toThrow(UsageError);
  });

  it('accepts empty values of --message and --author', () => {
    expect(parseCommandLine(['channel', 'post', '7', '--author=', '--message', '']))
      .toMatchObject({ operation: { author: '', content: '' } });
  });

  it.each(['1', '300'])('accepts --timeout %s', (value) => {
    expect(parse(`channel connect 7 --timeout ${value}`))
      .toMatchObject({ timeoutSeconds: Number(value) });
  });

  it.each([
    '',
    'channel',
    'nope',
    'channel nope',
    'channel connect',
    'channel connect 7 8',
    'channel post 7 --author bot',
    'channel post 7 --message done',
    'channel connect 7 --nope',
    'channel connect 7 -x',
    'channel connect 7 --token abc',
    'channel connect 7 --after 1',
    'channel --after 1 read 7',
    '--limit 1 channel read 7',
    'channel read 7 --after',
    'channel read 7 --after 1 --after 2',
    'channel read 7 --timeout 5 --timeout 5',
    'channel read 7 --timeout 0',
    'channel read 7 --timeout 301',
    'channel read 7 --timeout 1.5',
    'channel read 7 --timeout=-1',
    'channel read 7 --timeout=',
    'channel read 7 --help=yes',
    '--help --help',
    '--help --nope',
    '--help nope',
    '--help channel connect 7 8',
    '--version --version',
    '--version nope',
  ])('rejects "%s"', (line) => {
    expect(() => parse(line)).toThrow(UsageError);
  });

  it('does not repeat what was typed in its messages', () => {
    for (const line of ['vc_secret', 'channel vc_secret', '--vc_secret', 'channel connect 7 vc_secret']) {
      expect(() => parse(line)).toThrow(UsageError);
      expect(() => parse(line)).not.toThrow(/vc_secret/);
    }
  });

  it.each([
    ['--help', 'program'],
    ['channel --help', 'channel'],
    ['channel post --help', 'post'],
    ['--help channel read', 'read'],
    ['channel connect 7 --help --version', 'connect'],
  ])('asks for help with "%s"', (line, topic) => {
    expect(parse(line)).toEqual({ type: 'help', topic });
  });

  it.each(['--version', 'channel --version', 'channel post --version'])(
    'asks for the version with "%s"',
    (line) => {
      expect(parse(line)).toEqual({ type: 'version' });
    },
  );
});
