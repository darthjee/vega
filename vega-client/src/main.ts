#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { run } from './cli.js';

const packageFile = new URL('../package.json', import.meta.url);
const { version } = JSON.parse(readFileSync(packageFile, 'utf8')) as { version: string };

const interruption = new AbortController();
const signals = ['SIGINT', 'SIGTERM'] as const;
const interrupt = (signal: NodeJS.Signals) => interruption.abort(signal);

signals.forEach((signal) => process.on(signal, interrupt));
// A reader that closes the pipe early ends the run without a stack trace.
process.stdout.on('error', () => process.exit(1));

const code = await run(process.argv.slice(2), {
  env: process.env,
  version,
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  signal: interruption.signal,
});

// With the work done, a signal ends the process as usual, even while output waits for its reader.
signals.forEach((signal) => process.off(signal, interrupt));
// Exit once both outputs are flushed: an abandoned name lookup must not keep the process alive.
process.stdout.write('', () => process.stderr.write('', () => process.exit(code)));
