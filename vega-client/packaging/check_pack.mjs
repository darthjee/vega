// Checks `npm pack` on a temporary copy of the package, so that the checkout and its `dist/` are
// left alone. Writes `pkg/current.tgz` (committed version) and `pkg/next.tgz` (raised version)
// for `check_install.sh`. Run from the package folder, with the development dependencies installed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync,
  symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve('.');
const OUTPUT = join(ROOT, 'pkg');
const COPIED = ['package.json', 'README.md', 'tsconfig.json', 'tsconfig.build.json', 'src'];
const STALE = 'throw new Error(\'stale output\');\n';

const work = mkdtempSync(join(tmpdir(), 'vega-client-pack-'));
const copy = join(work, 'package');
const main = join(copy, 'dist', 'main.js');

const report = (text) => process.stdout.write(`ok: ${text}\n`);
const manifest = () => JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));

function pack() {
  const destination = mkdtempSync(join(work, 'tarball-'));
  execFileSync('npm', ['pack', '--pack-destination', destination], {
    cwd: copy,
    env: { ...process.env, npm_config_update_notifier: 'false' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const [name] = readdirSync(destination);
  return join(destination, name);
}

/** Reads the files of a tarball, as paths relative to the package with their contents. */
function contents(tarball) {
  const directory = mkdtempSync(join(work, 'unpacked-'));
  execFileSync('tar', ['-xzf', tarball, '-C', directory]);
  const root = join(directory, 'package');

  return Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((path) => [path.slice(root.length + 1), readFileSync(path, 'utf8')]));
}

function expectedFiles() {
  const compiled = readdirSync(join(copy, 'src'), { recursive: true })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => `dist/${name.replace(/\.ts$/, '.js')}`);

  return ['README.md', 'package.json', ...compiled].sort();
}

try {
  COPIED.forEach((name) => cpSync(join(ROOT, name), join(copy, name), { recursive: true }));
  symlinkSync(join(ROOT, 'node_modules'), join(copy, 'node_modules'));

  assert.ok(!existsSync(join(copy, 'dist')), 'the copy starts without compiled output');
  const current = pack();
  const fresh = contents(current);
  assert.deepEqual(Object.keys(fresh).sort(), expectedFiles(), 'unexpected tarball contents');
  assert.ok(fresh['dist/main.js'].startsWith('#!/usr/bin/env node\n'), 'the shebang is missing');
  report('packing without compiled output');

  writeFileSync(main, STALE);
  writeFileSync(join(copy, 'dist', 'removed.js'), STALE);
  assert.deepEqual(contents(pack()), fresh, 'stale compiled output reached the tarball');
  report('packing with stale compiled output');

  const { version } = manifest();
  const [major, minor, patch] = version.split('.').map(Number);
  const raised = { ...manifest(), version: `${major}.${minor}.${patch + 1}` };
  writeFileSync(join(copy, 'package.json'), `${JSON.stringify(raised, null, 2)}\n`);
  const next = pack();

  rmSync(OUTPUT, { recursive: true, force: true });
  mkdirSync(OUTPUT);
  copyFileSync(current, join(OUTPUT, 'current.tgz'));
  copyFileSync(next, join(OUTPUT, 'next.tgz'));
  report(`wrote pkg/current.tgz (${version}) and pkg/next.tgz (${raised.version})`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
