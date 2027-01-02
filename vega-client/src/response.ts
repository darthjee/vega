import { ExitCode, Failure } from './failure.js';
import { redact } from './redact.js';
import type { ApiResponse } from './transport.js';

/** Control and invisible formatting characters, which server text must not bring to a terminal. */
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
/** The same characters, but for the ones that are whitespace between JSON tokens. */
const UNSAFE_IN_JSON = /(?![\t\n\r])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
const STRING_LITERAL = /"[^"\\]*(?:\\.[^"\\]*)*"/g;

/**
 * Turns an answer into the text a successful command prints.
 *
 * @param {ApiResponse} response - status and body, with the token already redacted
 * @param {string[]} fields - fields a success body must carry
 * @param {string} token - value that must not be printed
 * @returns {string} the body as received, without surrounding whitespace, safe to print
 * @throws {Failure} when the answer is a refusal, a server error or not what was expected
 */
export function readResponse(
  { status, body }: ApiResponse,
  fields: string[],
  token: string,
): string {
  checkStatus(status, body, token);

  const value = parse(body);
  if (value === undefined) {
    throw invalid(status, body.trim() === '' ? 'empty body' : 'body is not JSON');
  }
  if (!isObject(value) || !fields.every((field) => Object.hasOwn(value, field))) {
    throw invalid(status, 'unexpected body shape');
  }

  return printable(body.trim(), token);
}

/**
 * The text of a valid JSON body as received, except for the strings holding the token once
 * decoded and for characters unsafe on a terminal, which are written as JSON escapes. The text
 * itself is scanned, as a repeated key would be lost by parsing it.
 */
function printable(json: string, token: string): string {
  return json
    .replace(STRING_LITERAL, (literal) => {
      const decoded = JSON.parse(literal) as string;
      const redacted = redact(decoded, token);

      return redacted === decoded ? literal : JSON.stringify(redacted);
    })
    .replace(UNSAFE_IN_JSON, escape);
}

function escape(character: string): string {
  return character
    .split('')
    .map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`)
    .join('');
}

/** Lets only a `2xx` status through. */
function checkStatus(status: number, body: string, token: string): void {
  if (status >= 400 && status < 600) {
    throw refusal(status, serverMessage(body, token));
  }
  if (status >= 300 && status < 400) {
    throw invalid(status, 'redirect not followed');
  }
  if (status < 200 || status >= 300) {
    throw invalid(status, 'unexpected status');
  }
}

function invalid(status: number, reason: string): Failure {
  return new Failure(`invalid response (${status}): ${reason}`, ExitCode.invalidResponse);
}

function refusal(status: number, message: string | undefined): Failure {
  const [label, exitCode] = classify(status);
  const detail = message ? `: ${message}` : '';

  return new Failure(`${label} (${status})${detail}`, exitCode);
}

function classify(status: number): [string, number] {
  if (status >= 500) {
    return ['server error', ExitCode.server];
  }
  if (status === 401) {
    return ['authentication failed', ExitCode.authentication];
  }
  if (status === 403 || status === 404) {
    return ['not found or not allowed', ExitCode.notFound];
  }
  return ['request rejected', ExitCode.rejected];
}

/** The `error.message` of an error body, when it is a string: nothing else of the body is shown. */
function serverMessage(body: string, token: string): string | undefined {
  const value = parse(body);
  const error = isObject(value) ? value.error : undefined;
  const message = isObject(error) ? error.message : undefined;

  if (typeof message !== 'string') {
    return undefined;
  }
  // Redacted on both sides of the removal, which could bring the token back together.
  return redact(redact(message, token).replace(UNPRINTABLE, ''), token);
}

function parse(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
