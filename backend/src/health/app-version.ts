import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Injection token for the application version reported by the liveness probe. */
export const APP_VERSION = Symbol('APP_VERSION');

/**
 * Reads the application version from `package.json`. Called once, at boot, by
 * `AppModule`'s `APP_VERSION` factory provider. There is no placeholder value:
 * a missing file or version fails the boot.
 * @param {string} [path] - The `package.json` to read; defaults to the one in
 *   the process working directory (the backend root).
 * @returns {string} The `version` field.
 * @throws {Error} When the file cannot be read or parsed, or `version` is
 *   missing or blank.
 */
export function readAppVersion(path: string = join(process.cwd(), 'package.json')): string {
  const { version } = JSON.parse(readFileSync(path, 'utf8')) as { version?: unknown };

  if (typeof version !== 'string' || version.trim() === '') {
    throw new Error(`Missing or blank "version" in ${path}`);
  }

  return version;
}
