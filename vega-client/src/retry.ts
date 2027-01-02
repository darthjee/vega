import { setTimeout } from 'node:timers/promises';
import type { Configuration } from './configuration.js';
import { type ApiRequest, type ApiResponse, send, TransportError } from './transport.js';

export type Delay = (milliseconds: number, signal?: AbortSignal) => Promise<unknown>;

export interface RetryOptions {
  /** Whether the request is safe to send again. */
  safe: boolean;
  signal?: AbortSignal;
  delay?: Delay;
}

const RETRY_DELAYS = [1000, 2000];
const RETRIED_STATUSES = [502, 503, 504];

const wait: Delay = (milliseconds, signal) => setTimeout(milliseconds, undefined, { signal });

/**
 * Sends a request, repeating a safe one after a network failure, a timeout, `502`, `503` or `504`.
 *
 * @param {Configuration} configuration - server URL, token and limits
 * @param {ApiRequest} request - method, path and body
 * @param {RetryOptions} options - whether to retry, and the interruption signal
 * @returns {Promise<ApiResponse>} the answer of the last attempt
 * @throws {Error} the failure of the last attempt, or of the interrupted wait
 */
export async function sendWithRetries(
  configuration: Configuration,
  request: ApiRequest,
  { safe, signal, delay = wait }: RetryOptions,
): Promise<ApiResponse> {
  const delays = safe ? RETRY_DELAYS : [];

  for (let attempt = 0; ; attempt += 1) {
    const last = attempt >= delays.length;

    try {
      const response = await send(configuration, request, signal);
      if (last || !RETRIED_STATUSES.includes(response.status)) {
        return response;
      }
    } catch (error) {
      if (last || signal?.aborted || !(error instanceof TransportError)) {
        throw error;
      }
    }
    await delay(delays[attempt], signal);
  }
}
