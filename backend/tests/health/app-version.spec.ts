import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readAppVersion } from '../../src/health/app-version.js';

describe('readAppVersion', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'app-version-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  function packageFile(content: string): string {
    const path = join(directory, 'package.json');
    writeFileSync(path, content);
    return path;
  }

  it('reads the backend package.json version by default', () => {
    const { version } = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')) as { version: string };

    expect(readAppVersion()).toBe(version);
  });

  it('reads the version of the given file', () => {
    expect(readAppVersion(packageFile('{"version":"1.2.3"}'))).toBe('1.2.3');
  });

  it('throws when the file is missing', () => {
    expect(() => readAppVersion(join(directory, 'absent.json'))).toThrow('ENOENT');
  });

  it.each(['{}', '{"version":""}', '{"version":"  "}', '{"version":1}'])('throws for %s', (content) => {
    expect(() => readAppVersion(packageFile(content))).toThrow('Missing or blank "version"');
  });
});
