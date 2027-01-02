import type { Configuration } from './configuration.js';
import { ExitCode, Failure } from './failure.js';
import type { Operation } from './operations.js';
import { readResponse } from './response.js';
import { type Delay, sendWithRetries } from './retry.js';
import { type ApiRequest, ResponseTooLargeError, TransportError } from './transport.js';

export interface Interruption {
  /** Aborted with the name of the received signal as its reason. */
  signal?: AbortSignal;
  delay?: Delay;
}

interface Call {
  request: ApiRequest;
  /** Fields a success body must carry. */
  fields: string[];
}

const AMBIGUOUS_CODES: number[] = [ExitCode.server, ExitCode.network, ExitCode.invalidResponse];
const AMBIGUOUS = 'the message may or may not have been stored';

/**
 * Runs one channel operation against the API.
 *
 * @param {Configuration} configuration - server URL, token and limits
 * @param {Operation} operation - the parsed command
 * @param {Interruption} interruption - signal and retry wait
 * @returns {Promise<string>} the JSON text to print
 * @throws {Failure} when the operation fails or is interrupted
 */
export async function execute(
  configuration: Configuration,
  operation: Operation,
  { signal, delay }: Interruption,
): Promise<string> {
  const { request, fields } = callOf(operation);
  const safe = operation.kind !== 'post';

  try {
    signal?.throwIfAborted();
    const response = await sendWithRetries(configuration, request, { safe, signal, delay });
    signal?.throwIfAborted();

    return readResponse(response, fields, configuration.token);
  } catch (error) {
    const failure = signal?.aborted ? interrupted(signal) : asFailure(error);

    if (safe || !(signal?.aborted || AMBIGUOUS_CODES.includes(failure.exitCode))) {
      throw failure;
    }
    throw new Failure(`${failure.message}; ${AMBIGUOUS}`, failure.exitCode);
  }
}

function callOf(operation: Operation): Call {
  const channel = `/channels/${operation.channelId}`;

  if (operation.kind === 'connect') {
    return { request: { method: 'GET', path: `${channel}.json` }, fields: ['id', 'lastSequence'] };
  }
  if (operation.kind === 'post') {
    const { author, content } = operation;

    return {
      request: { method: 'POST', path: `${channel}/messages.json`, body: { author, content } },
      fields: ['sequence'],
    };
  }

  const query = new URLSearchParams();
  for (const name of ['after', 'limit'] as const) {
    const value = operation[name];
    if (value !== undefined) {
      query.set(name, value);
    }
  }
  const search = query.size > 0 ? `?${query}` : '';

  return {
    request: { method: 'GET', path: `${channel}/messages.json${search}` },
    fields: ['messages', 'nextCursor', 'hasMore'],
  };
}

function interrupted({ reason }: AbortSignal): Failure {
  const exitCode = reason === 'SIGTERM' ? ExitCode.terminated : ExitCode.interrupted;

  return new Failure('interrupted', exitCode);
}

/** Errors with no known cause are thrown as they are, to be reported as unexpected. */
function asFailure(error: unknown): Failure {
  if (error instanceof Failure) {
    return error;
  }
  if (error instanceof TransportError) {
    return new Failure(`network failure: ${error.message}`, ExitCode.network);
  }
  if (error instanceof ResponseTooLargeError) {
    return new Failure(`invalid response: ${error.message}`, ExitCode.invalidResponse);
  }
  throw error;
}
