import { ExitCode, Failure } from './failure.js';
import { redact } from './redact.js';
import type { ApiResponse } from './transport.js';

/** Control and invisible formatting characters, which server text must not bring to a terminal. */
const UNPRINTABLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/**
 * Turns an answer into the text a successful command prints.
 *
 * @param {ApiResponse} response - status and body, with the token already redacted
 * @param {string[]} fields - fields a success body must carry
 * @param {string} token - value that must not be printed
 * @returns {string} the body as received, without surrounding whitespace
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

  // A token written with JSON escapes only shows once decoded; the body is then rewritten.
  const decoded = JSON.stringify(value);
  const redacted = redact(decoded, token);
  return redacted === decoded ? body.trim() : redacted;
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
