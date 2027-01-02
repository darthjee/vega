import { parseArgs } from 'node:util';
import { UsageError } from './errors.js';
import type { CommandName, Operation } from './operations.js';

export type HelpTopic = 'program' | 'channel' | CommandName;

export type Invocation =
  | { type: 'help'; topic: HelpTopic }
  | { type: 'version' }
  | { type: 'command'; operation: Operation; baseUrl?: string; timeoutSeconds: number };

type Values = Map<string, string>;

interface Line {
  positionals: string[];
  values: Values;
  flags: Set<string>;
  /** Command options given before the command word, by name. */
  early: Set<string>;
}

const DEFAULT_TIMEOUT_SECONDS = 30;
const MAX_TIMEOUT_SECONDS = 300;
const GLOBAL_OPTIONS = ['base-url', 'timeout'];
const FLAGS = ['help', 'version'];
const COMMAND_OPTIONS: Record<CommandName, string[]> = {
  connect: [],
  post: ['author', 'message'],
  read: ['after', 'limit'],
};
const STRING_OPTIONS = [...GLOBAL_OPTIONS, ...Object.values(COMMAND_OPTIONS).flat()];

/**
 * Parses the command line. Messages of the errors never carry what the user typed, which could
 * be a token given by mistake: they only name options and commands the client knows.
 *
 * @param {string[]} argv - arguments after the executable
 * @returns {Invocation} what was asked for
 * @throws {UsageError} when the command line is not valid
 */
export function parseCommandLine(argv: string[]): Invocation {
  const line = readLine(argv);
  const timeoutSeconds = readTimeout(line.values.get('timeout'));
  const topic = readTopic(line.positionals);

  checkOptions(line, topic);

  if (line.flags.has('help')) {
    checkArgumentCount(line.positionals, topic);
    return { type: 'help', topic };
  }
  if (line.flags.has('version')) {
    checkArgumentCount(line.positionals, topic);
    return { type: 'version' };
  }

  const operation = readOperation(line, topic);
  return { type: 'command', operation, baseUrl: line.values.get('base-url'), timeoutSeconds };
}

function readLine(argv: string[]): Line {
  const { tokens } = parseArgs({
    args: argv,
    strict: false,
    tokens: true,
    allowPositionals: true,
    options: Object.fromEntries([
      ...STRING_OPTIONS.map((name) => [name, { type: 'string' as const }]),
      ...FLAGS.map((name) => [name, { type: 'boolean' as const }]),
    ]),
  });
  const line: Line = { positionals: [], values: new Map(), flags: new Set(), early: new Set() };

  for (const token of tokens) {
    if (token.kind === 'positional') {
      line.positionals.push(token.value);
    } else if (token.kind === 'option') {
      readOption(line, token);
    }
  }
  return line;
}

interface OptionToken {
  name: string;
  rawName: string;
  value?: string;
  inlineValue?: boolean;
}

function readOption(line: Line, { name, rawName, value, inlineValue }: OptionToken): void {
  const isFlag = FLAGS.includes(name);

  if (rawName !== `--${name}` || !(isFlag || STRING_OPTIONS.includes(name))) {
    throw new UsageError('unknown option');
  }
  if (line.flags.has(name) || line.values.has(name)) {
    throw new UsageError(`option --${name} is repeated`);
  }
  if (isFlag) {
    readFlag(line, name, value);
    return;
  }
  line.values.set(name, optionValue(name, value, inlineValue));
  if (!GLOBAL_OPTIONS.includes(name) && line.positionals.length < 2) {
    line.early.add(name);
  }
}

function readFlag({ flags }: Line, name: string, value: string | undefined): void {
  if (value !== undefined) {
    throw new UsageError(`option --${name} takes no value`);
  }
  flags.add(name);
}

function optionValue(name: string, value: string | undefined, inlineValue?: boolean): string {
  if (value === undefined) {
    throw new UsageError(`option --${name} needs a value`);
  }
  if (!inlineValue && value.startsWith('-')) {
    throw new UsageError(`option --${name} needs the --${name}=value form for a value starting with -`);
  }
  return value;
}

function readTimeout(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_TIMEOUT_SECONDS;
  }

  const seconds = Number(value);
  if (!/^[0-9]+$/.test(value) || seconds < 1 || seconds > MAX_TIMEOUT_SECONDS) {
    throw new UsageError(`option --timeout must be an integer from 1 to ${MAX_TIMEOUT_SECONDS}`);
  }
  return seconds;
}

function readTopic([group, command]: string[]): HelpTopic {
  if (group === undefined) {
    return 'program';
  }
  if (group !== 'channel') {
    throw new UsageError('unknown command');
  }
  if (command === undefined) {
    return 'channel';
  }
  if (!Object.hasOwn(COMMAND_OPTIONS, command)) {
    throw new UsageError('unknown command');
  }
  return command as CommandName;
}

function isCommand(topic: HelpTopic): topic is CommandName {
  return topic !== 'program' && topic !== 'channel';
}

function checkOptions({ values, early }: Line, topic: HelpTopic): void {
  const allowed = [...GLOBAL_OPTIONS, ...(isCommand(topic) ? COMMAND_OPTIONS[topic] : [])];

  for (const name of values.keys()) {
    if (!allowed.includes(name) || early.has(name)) {
      throw new UsageError(`option --${name} does not apply there`);
    }
  }
}

/** Rejects arguments beyond the group, the command and its channel id. */
function checkArgumentCount(positionals: string[], topic: HelpTopic): void {
  if (isCommand(topic) && positionals.length > 3) {
    throw new UsageError('too many arguments');
  }
}

function readOperation({ positionals, values }: Line, topic: HelpTopic): Operation {
  if (!isCommand(topic)) {
    throw new UsageError('missing command');
  }
  checkArgumentCount(positionals, topic);

  const channelId = positionals[2];
  if (channelId === undefined) {
    throw new UsageError('missing argument <channel-id>');
  }
  checkDigits(channelId, 'argument <channel-id>');
  if (topic === 'connect') {
    return { kind: topic, channelId };
  }
  if (topic === 'read') {
    const after = values.get('after');
    const limit = values.get('limit');

    checkDigits(after, 'option --after');
    checkDigits(limit, 'option --limit');
    return { kind: topic, channelId, after, limit };
  }
  return {
    kind: topic,
    channelId,
    author: required(values, 'author'),
    content: required(values, 'message'),
  };
}

/** Keeps an argument from changing the request path or query. The range is the server's rule. */
function checkDigits(value: string | undefined, name: string): void {
  if (value !== undefined && !/^[0-9]+$/.test(value)) {
    throw new UsageError(`${name} must be made of digits only`);
  }
}

function required(values: Values, name: string): string {
  const value = values.get(name);
  if (value === undefined) {
    throw new UsageError(`missing option --${name}`);
  }
  return value;
}
